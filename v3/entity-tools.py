"""Exercise multi-file import, the template gallery, undo, drafts and the real explorer menu."""
import argparse
import json
import os
import runpy
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

B = runpy.run_path(str(Path(__file__).with_name('entity-browser.py')))
field, panel, action = (B[x] for x in ('field', 'panel', 'action'))


def run(page, out, brisa):
    assert not page.evaluate('!!globalThis.SuperiorEntityView'), 'Eager renderer'
    studio = B['start'](page, True, None)
    studio.locator('[data-template=blank]').wait_for()
    assert studio.locator('[data-template]').count() == 9
    B['capture'](page, out, 'gallery')
    studio.locator('[data-template=blank]').click()
    field(studio, 'name').fill('Cloud')
    action(studio, 'mode')
    expect(field(studio, 'slug')).to_have_value('cloud')
    field(studio, 'slug').fill('cloud_e')
    action(studio, 'undo')
    expect(field(studio, 'slug')).to_have_value('cloud')
    action(studio, 'redo')
    expect(field(studio, 'slug')).to_have_value('cloud_e')
    action(studio, 'back')
    action(studio, 'resume')
    expect(field(studio, 'name')).to_have_value('Cloud')
    panel(studio, 'appearance')
    doc = json.loads(brisa[B['GEO']])
    geo = doc['minecraft:geometry'][0]
    other = json.loads(json.dumps(geo))
    other['description']['identifier'] = 'geometry.demo.other'
    doc['minecraft:geometry'].insert(0, other)
    # No external game assets. The inputs are the original Brisa files from our UI test.
    png = next(v for k, v in brisa.items() if k.startswith('RP/textures/entity/') and k.endswith('.png'))
    with page.expect_file_chooser() as picker:
        action(studio, 'import')
    picker.value.set_files([
        {'name': 'brisa.geo.json', 'mimeType': 'application/json', 'buffer': json.dumps(doc).encode()},
        {'name': 'brisa.animation.json', 'mimeType': 'application/json', 'buffer': brisa[B['ANIM']]},
        {'name': 'brisa.png', 'mimeType': 'image/png', 'buffer': png}])
    field(studio, 'geometry').locator('option[value="geometry.demo.other"]').wait_for(state='attached')
    field(studio, 'geometry').select_option(geo['description']['identifier'])
    panel(studio, 'animation')
    expect(field(studio, 'walk')).to_have_value('animation.brisa.brisa.walk')
    action(studio, 'play-walk')
    panel(studio, 'texture')
    action(studio, 'add-variant')
    field(studio, 'skin').wait_for()
    panel(studio, 'egg')
    field(studio, 'eggFile').set_input_files({'name': 'egg.png', 'mimeType': 'image/png', 'buffer': png})
    expect(field(studio, 'eggTexture')).to_have_value('brisa_cloud_e_egg')
    panel(studio, 'effects')
    field(studio, 'sound_spawn').select_option('random.orb')
    field(studio, 'particle_spawn').select_option('minecraft:heart_particle')
    panel(studio, 'hitbox')
    action(studio, 'fit')
    assert float(field(studio, 'width').input_value()) > .1
    assert studio.locator('input[data-scene=hitbox]').is_checked()
    action(studio, 'review')
    studio.locator('details:not(.ed-review) summary').click()
    field(studio, 'templateName').fill('Cloud setup')
    action(studio, 'apply')
    action(studio, 'done')
    B['workshop'](page, 'Proyectos')
    raw = B['unpack'](B['export'](page, True, '.brproject'))
    assert 'entity-designer/template-cloud_setup.json' in raw
    assert json.loads(raw['RP/textures/item_texture.json'])['texture_data']['brisa_cloud_e_egg']['textures'] == 'textures/items/brisa_cloud_e_egg'
    assert raw['RP/textures/items/brisa_cloud_e_egg.png'] == png
    desc = json.loads(raw['RP/entity/cloud_e.entity.json'])['minecraft:client_entity']['description']
    assert desc['spawn_egg']['texture'] == 'brisa_cloud_e_egg'
    assert desc['geometry']['default'] == geo['description']['identifier']
    assert 'variant_1' in desc['textures'] and 'random.orb' in desc['sound_effects'].values()
    assert 'minecraft:heart_particle' in desc['particle_effects'].values()
    assert not page.evaluate("Object.keys(localStorage).filter(k=>k.startsWith('workshop.v3.')).some(k=>localStorage[k].length>1024)")
    box = B['workshop'](page, 'Crear')
    box.locator('.option').filter(has_text='Entity Designer').click()
    studio.get_by_text('Cloud setup', exact=True).click()
    expect(field(studio, 'name')).to_have_value('')
    panel(studio, 'animation')
    expect(field(studio, 'walk')).to_have_value('animation.brisa.brisa.walk')
    action(studio, 'close')
    studio.wait_for(state='detached')
    page.get_by_text('entities', exact=True).first.click()
    page.get_by_text('cloud_e.json', exact=True).first.click(button='right')
    menu = page.get_by_text('Entity Designer', exact=True).filter(visible=True)
    menu.wait_for()
    B['capture'](page, out, 'explorer')
    menu.click()
    expect(field(studio, 'name')).to_have_value('Cloud')
    expect(studio.locator('input[data-field=name]')).to_have_value('Cloud')
    print('Gallery, draft, undo/redo, geometry selection, PNG, egg atlas, variants, effects, template and explorer passed.')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('desktop', type=Path, nargs='?', default=Path('app/assets'))
    cli.add_argument('--sample', type=Path, default=Path('build/qa18/brisa/android-Brisa.brproject'))
    cli.add_argument('--out', type=Path, default=Path('build/qa18/tools'))
    args = cli.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ['CHROME'])
        with B['session'](browser, args.desktop.resolve(strict=True), True, args.out, 'tools') as page:
            run(page, args.out, B['unpack'](args.sample.read_bytes()))
        browser.close()
