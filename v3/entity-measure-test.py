"""Measure Brisa in both editor profiles. Sources may be directories or signed packages.
These are Playwright WebView simulations, not Bedrock or native device tests.
"""
from pathlib import Path
import argparse
import json
import math
import os
import runpy

from playwright.sync_api import expect, sync_playwright

api = runpy.run_path('v3/entity-browser.py')
action, panel = api['action'], api['panel']


def test(page, pc, out, backup):
    studio = api['start'](page, pc, backup)

    def field(key):
        return api['field'](studio, key)

    def fitted():
        # Bedrock 26.71 multiplies the component dimensions by minecraft:scale.
        # Brisa's rest model spans 21 units vertically and reaches Z = 15.5.
        expect(field('height')).to_have_value('1.3125')
        expect(field('width')).to_have_value('1.9375')
        scale = float(field('scale').input_value())
        assert math.isclose(scale * 1.3125, 15)
        assert math.isclose(scale * 1.9375, 22.142857142857142)

    profile = 'windows' if pc else 'android'
    if backup:
        studio.locator('[data-actor$=":brisa"]').click()
        panel(studio, 'measure')
        expect(studio.locator('[data-measure=size]')).to_contain_text(' × 15 × ')
        action(studio, 'review-hitbox')
        fitted()
        page.keyboard.press('Escape')
        studio.wait_for(state='detached')
        api['workshop'](page, 'Proyectos')
        return
    studio.locator('[data-template=peaceful]').click()
    field('name').fill('Brisa')
    panel(studio, 'hitbox')
    field('height').focus()
    field('height').fill('3,750001')
    field('height').blur()
    expect(field('height')).to_have_value('3.750001')
    field('height').fill('')
    field('height').blur()
    expect(field('height')).to_have_value('')
    action(studio, 'review')
    expect(field('height')).to_have_attribute('aria-invalid', 'true')
    field('height').fill('1')
    field('height').blur()
    action(studio, 'measure')
    for value in ('3,75', '15', '15'):
        field('targetHeight').fill(value)
        action(studio, 'apply-height')
        expect(studio.locator('[data-measure=size]')).to_contain_text(' × '+value.replace(',', '.')+' × ')
    for key in ('blocks', 'player', 'ruler'):
        field(key).check()
    api['capture'](page, out, profile+'-measures')
    field('units').select_option('16')
    expect(studio.locator('[data-measure=size]')).to_contain_text(' × 240 × ')
    field('units').select_option('1')
    expect(studio.locator('.sev-line')).to_be_hidden()
    field('pose').select_option('current')
    expect(studio.locator('.sev-line')).to_be_visible()
    field('pose').select_option('sample')
    expect(studio.locator('[data-measure=size]')).to_contain_text('≈')
    field('pose').select_option('rest')
    expect(studio.locator('.sev-line')).to_be_hidden()
    field('bone').select_option('0')
    field('bone').select_option('-1')
    field('visibleOnly').check()
    studio.locator('details:has([data-field=comparison]) > summary').click()
    field('comparison').select_option('zombie')
    studio.locator('details:has([data-field=opening]) > summary').click()
    field('opening').select_option('door')
    expect(studio.locator('[data-measure=clearance]')).to_contain_text('Y -13')
    field('openingX').fill('32')
    field('openingZ').fill('32')
    field('openingY').fill('18')
    expect(studio.locator('[data-measure=clearance]')).to_contain_text('Y +3')
    field('openingY').fill('12')
    expect(studio.locator('[data-measure=clearance]')).to_contain_text('Y -3')
    studio.locator('[data-measure=clearance]').scroll_into_view_if_needed()
    api['capture'](page, out, profile+'-opening')
    studio.locator('details:has([data-field=snap]) > summary').click()
    action(studio, 'probe-front')
    canvas = studio.locator('canvas.sev-canvas')
    canvas.click(position={'x': 90, 'y': 100})
    canvas.click(position={'x': 145, 'y': 152})
    expect(studio.locator('[data-measure=distance]')).to_contain_text('Dist')
    if pc:
        for refs in (False, True):
            field('references').set_checked(refs)
            with page.expect_download() as download:
                action(studio, 'capture')
            data = download.value.path().read_bytes()
            assert data.startswith(b'\x89PNG') and data[25] == 6
            (out/('viewer-'+str(refs)+'.png')).write_bytes(data)
    action(studio, 'review-hitbox')
    expect(field('height')).to_have_value('1')
    scale = float(field('scale').input_value())
    action(studio, 'fit')
    fitted()
    knob = studio.locator('[data-resize=height]')
    knob.wait_for()
    knob.press('ArrowUp')
    assert float(field('height').input_value()) * scale > 15
    action(studio, 'undo')
    fitted()
    if pc:
        knob.hover()
        page.mouse.down()
        rect = knob.bounding_box()
        page.mouse.move(rect['x']+18, rect['y']+68, steps=8)
        page.mouse.up()
        assert float(field('height').input_value()) * scale < 15
        action(studio, 'undo')
        fitted()
    api['save'](page, studio, out, profile+'-brisa')
    api['workshop'](page, 'Proyectos')
    backup = api['export'](page, pc, '.brproject')
    addon = api['export'](page, pc, '.mcaddon')
    for package in (backup, addon):
        files = api['unpack'](package)
        doc, = [json.loads(v) for k, v in files.items() if k.endswith(api['BP'])]
        parts = doc['minecraft:entity']['components']
        assert parts['minecraft:collision_box'] == dict(width=1.9375, height=1.3125)
        assert math.isclose(parts['minecraft:collision_box']['height'] * parts['minecraft:scale']['value'], 15)
        assert math.isclose(parts['minecraft:scale']['value'], scale)
    return backup



def matrix(page, pc):
    values = (.125, 3.75, 4, 15, 64, 65)
    studio = api['start'](page, pc, None)

    def designer():
        box = api['workshop'](page, 'Crear')
        box.locator('.option').filter(has_text='Entity Designer').click()
        studio.locator('dialog[open]').wait_for()

    for i, value in enumerate(values):
        if i:
            designer()
        studio.locator('[data-template=peaceful]').click()
        api['field'](studio, 'name').fill('Measure'+str(i))
        panel(studio, 'hitbox')
        for key in ('width', 'height', 'scale'):
            field = api['field'](studio, key)
            field.fill(str(value))
            field.blur()
            assert float(field.input_value()) == value
        for step in ('review', 'apply', 'done'):
            action(studio, step)
        studio.wait_for(state='detached')
        designer()
        studio.locator('[data-actor$=":measure'+str(i)+'"]').click()
        panel(studio, 'hitbox')
        for key in ('width', 'height', 'scale'):
            assert float(api['field'](studio, key).input_value()) == value
        page.keyboard.press('Escape')
        studio.wait_for(state='detached')
        print('saved and reopened', value, flush=True)
    api['workshop'](page, 'Proyectos')
    for ext in ('.brproject', '.mcaddon'):
        files = api['unpack'](api['export'](page, pc, ext))
        for i, value in enumerate(values):
            doc, = [json.loads(v) for k, v in files.items() if k.endswith('BP/entities/measure'+str(i)+'.json')]
            parts = doc['minecraft:entity']['components']
            assert parts['minecraft:collision_box'] == dict(width=value, height=value)
            assert parts['minecraft:scale']['value'] == value
        print(ext, 'verified', values, flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mobile', type=Path)
    parser.add_argument('pc', type=Path)
    parser.add_argument('--out', type=Path, default=Path('build/qa182/measure'))
    parser.add_argument('--matrix', action='store_true', help='Also round-trip all six requested dimensions')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROME'))
        try:
            for start in (False, True):
                if args.matrix:
                    path = (args.mobile, args.pc)[start].resolve(strict=True)
                    with api['session'](browser, path, start, args.out, 'matrix-'+str(start)) as page:
                        matrix(page, start)
                archive = None
                for pc in (start, not start):
                    path = (args.mobile, args.pc)[pc].resolve(strict=True)
                    step = ('windows' if pc else 'android')+('-open' if archive else '-new')
                    print(step, flush=True)
                    with api['session'](browser, path, pc, args.out, step) as page:
                        archive = test(page, pc, args.out, archive)
        finally:
            browser.close()
    print('Brisa measured and transferred in both directions, including compiled dimensions.')
