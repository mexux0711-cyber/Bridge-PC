"""Check the Entity Designer pickers, texture-first import and a large PNG round trip.

Run with CHROME and Playwright as in BUILD.md.
    python v3/entity-picker-test.py path/to/portable.zip
    python v3/entity-picker-test.py path/to/mobile.apk --mobile

Browser controls receive File objects. This checks the web editor, not OS pickers.
The browser's memory hint is set to 4 GiB to exercise the larger import budget.
"""
import argparse
import base64
import os
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright

api = runpy.run_path(str(Path(__file__).with_name('entity-browser.py')))
texture = 'RP/textures/entity/iris_azul.png'
model = 'RP/models/entity/Brisa azul.geo.json'
animation = 'RP/animations/Brisa azul.animation.json'
clip = 'animation.brisa.brisa.walk'
geometry = 'geometry.brisa.brisa'


def large_png(page):
    # A deterministic RGBA plane that does not compress below the old limit.
    encoded = page.evaluate("""() => {
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = 1024
        const ctx = canvas.getContext('2d'), data = ctx.createImageData(1024, 1024)
        let state = 52345512
        for (let i = 0; i < data.data.length; i++) {
            state ^= state << 13
            state ^= state >>> 17
            state ^= state << 5
            data.data[i] = state & 255
        }
        ctx.putImageData(data, 0, 0)
        return canvas.toDataURL().split(',')[1]
    }""")
    png = base64.b64decode(encoded)
    assert 2 * 1048576 < len(png) <= 8 * 1048576
    return png


def run(browser, inputs, desktop, out):
    sample = api['unpack'](Path('examples/Brisa.brproject').read_bytes())
    with api['session'](browser, inputs, desktop, out, 'separate-imports') as page:
        page.evaluate("Object.defineProperty(navigator, 'deviceMemory', {value:4})")
        studio = api['start'](page, desktop, None)

        def field(key):
            return api['field'](studio, key)

        def action(key):
            api['action'](studio, key)

        def panel(key):
            api['panel'](studio, key)

        def upload(key, name, data, accept):
            with page.expect_file_chooser() as event:
                action(key)
            picker = event.value
            assert picker.is_multiple()
            assert picker.element.get_attribute('accept') == accept
            picker.set_files([dict(name=name, mimeType='application/octet-stream', buffer=data)])

        png = large_png(page)
        studio.locator('[data-template=blank]').click()
        field('name').fill('Luna')
        panel('texture')
        upload('import', 'Íris azul.png', png, 'image/png,.png')
        expect(field('texture')).to_have_value('textures/entity/iris_azul', timeout=15000)
        panel('animation')
        upload('animation-import', 'Brisa azul.animation.json', sample[api['ANIM']], '.animation.json')
        expect(field('walk')).to_have_value(clip)
        field('walk').select_option(clip)
        panel('appearance')
        # All files bypasses MIME filtering, not the operation's content/type guard.
        upload('geometry-import-all', 'wrong.animation.json', sample[api['ANIM']], None)
        expect(studio.locator('.ed-note')).to_contain_text('wrong.animation.json')
        upload('geometry-import', 'Brisa azul.geo.json', sample[api['GEO']], '.geo.json')
        expect(field('geometry')).to_have_value(geometry)
        field('geometry').select_option('@golem')
        expect(studio.locator('.ed-props')).to_contain_text('tail')
        panel('animation')
        expect(field('walk')).to_have_value(clip)
        expect(studio.locator('.ed-props')).to_contain_text('tail')
        panel('appearance')
        field('geometry').select_option(geometry)
        panel('texture')
        expect(field('texture')).to_have_value('textures/entity/iris_azul')
        action('review')
        action('apply')
        action('done')
        api['workshop'](page, 'Proyectos')
        backup = api['export'](page, desktop, '.brproject')
        raw = api['unpack'](backup)
        assert raw[texture] == png
        assert raw[model] == sample[api['GEO']]
        assert raw[animation] == sample[api['ANIM']]
        addon = api['unpack'](api['export'](page, desktop, '.mcaddon'))
        assert addon['Brisa ' + texture] == png
    with api['session'](browser, inputs, desktop, out, 'restore-imports') as page:
        page.evaluate("Object.defineProperty(navigator, 'deviceMemory', {value:4})")
        studio = api['start'](page, desktop, backup)
        studio.locator('[data-actor="brisa:luna"]').click()
        panel('texture')
        expect(field('texture')).to_have_value('textures/entity/iris_azul')
        panel('animation')
        expect(field('walk')).to_have_value(clip)
        action('close')
        api['workshop'](page, 'Proyectos')
        restored = api['unpack'](api['export'](page, desktop, '.brproject'))
        for path in (texture, model, animation):
            assert restored[path] == raw[path]
    print('Desktop' if desktop else 'Mobile', len(png),
          'PNG bytes, typed filters, bone warnings, model changes, backup, export and restore passed.')


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('inputs', type=Path, nargs='?', default=Path('app/assets'))
    cli.add_argument('--mobile', action='store_true')
    args = cli.parse_args()
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ['CHROME'])
        try:
            run(browser, args.inputs.resolve(strict=True), not args.mobile, Path(tmp))
        finally:
            browser.close()
