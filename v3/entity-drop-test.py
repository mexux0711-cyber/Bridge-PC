"""Drop a batch from an isolated local directory into the packaged Windows editor.

Use a Playwright build with Locator.drop. The DataTransfer is simulated and the
files are read from disk. No permission to write to a cloud folder is required.
"""
from hashlib import sha256
import os
from pathlib import Path
import runpy
import sys
from tempfile import TemporaryDirectory
from playwright.sync_api import expect, sync_playwright

api = runpy.run_path(str(Path(__file__).with_name('entity-browser.py')))


def run(browser, package, temp):
    raw = api['unpack'](Path('examples/Brisa.brproject').read_bytes())
    png = next(data for path, data in raw.items() if path.startswith('RP/textures/entity/') and path.endswith('.png'))
    folder = temp / 'External folder 演示'
    folder.mkdir()
    paths = [folder / name for name in ('Brísa azul.animation.json', 'Brísa azul.geo.json', 'Brísa azul.png')]
    for path, data in zip(paths, (raw[api['ANIM']], raw[api['GEO']], png)):
        path.write_bytes(data)
    before = [sha256(f.read_bytes()).digest() for f in paths]
    with api['session'](browser, package, True, temp, 'external-drop') as page:
        studio = api['start'](page, True, None)
        studio.locator('[data-template=blank]').click()
        api['field'](studio, 'name').fill('Luna')
        panel = lambda key: api['panel'](studio, key)
        field = lambda key: api['field'](studio, key)
        panel('appearance')
        target = studio.locator('.ed-body')
        target.drop({'files': paths})
        expect(field('geometry')).to_have_value('geometry.brisa.brisa', timeout=15000)
        panel('animation')
        expected = 'animation.brisa.brisa.walk'
        expect(field('walk')).to_have_value(expected)
        field('walk').select_option(expected)
        panel('appearance')
        with page.expect_file_chooser() as event:
            api['action'](studio, 'geometry-import')
        # Android WebView bubbles cancel from the file input to the surrounding
        # dialog. The editor must not interpret this as a request to close it.
        alerts = []
        page.on('dialog', lambda dialog: alerts.append(dialog.message))
        event.value.element.dispatch_event('cancel', {'bubbles': True})
        assert not alerts, alerts
        event.value.set_files([])
        expect(field('geometry')).to_have_value('geometry.brisa.brisa')
        target.drop({'files': paths})
        expect(studio.locator('.ed-note')).to_contain_text('Check the selected resources', timeout=15000)
        panel('animation')
        expect(field('walk')).to_have_value(expected)
        assert field('walk').locator('option[value="'+expected+'"]').count() == 1
        panel('texture')
        expect(field('texture')).to_have_value('textures/entity/brisa_azul')
        assert before == [sha256(f.read_bytes()).digest() for f in paths]
        print('Repeated multi-file drop, empty selection, Unicode names, single Walk and input bytes passed.')


if __name__ == '__main__':
    with TemporaryDirectory() as temp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ['CHROME'])
        try:
            run(browser, Path(sys.argv[1]).resolve(strict=True), Path(temp))
        finally:
            browser.close()
