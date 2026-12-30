"""Regression check for Entity Designer dimensions in the two packaged clients.

Run at the Superior Bridge checkout root with Python 3.10+, CHROME and Playwright
configured as in BUILD.md, using trusted packages:
    python check_entity_dimensions.py mobile.apk pc.zip

This reuses v3/entity-browser.py and the current editor's UI selectors. Imports
are simulated. It does not install an app, write to a real project or launch Bedrock.
Expected after the fix: direct input and slider agree, and fitting the test model
at scale 1 yields 65 blocks, without a silent cap. A UI redesign may require
updating the locators or handling an explicit confirmation in the test.
"""
import argparse
import json
import math
import os
import runpy
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

API = runpy.run_path('v3/entity-browser.py')
GEO_ID = 'geometry.qa.column'
GEOMETRY = {
    'format_version': '1.16.0',
    'minecraft:geometry': [{
        'description': {'identifier': GEO_ID, 'texture_width': 64, 'texture_height': 64},
        'bones': [{'name': 'pillar', 'pivot': [0, 0, 0], 'cubes': [{
            'origin': [-8, 0, -8], 'size': [16, 1040, 16],
            'uv': {face: {'uv': [0, 0], 'uv_size': [16, 16]}
                   for face in ('north', 'east', 'south', 'west', 'up', 'down')}
        }]}]
    }]
}


def exercise(page, desktop):
    studio = API['start'](page, desktop, None)
    studio.locator('[data-template=peaceful]').click()

    def field(key):
        return API['field'](studio, key)

    field('name').fill('Altura')
    API['panel'](studio, 'appearance')
    with page.expect_file_chooser() as event:
        API['action'](studio, 'geometry-import')
    event.value.set_files({
        'name': 'column.geo.json', 'mimeType': 'application/json',
        'buffer': json.dumps(GEOMETRY).encode()
    })
    expect(field('geometry')).to_have_value(GEO_ID, timeout=15000)
    API['panel'](studio, 'hitbox')
    results = []

    def compare(key, target, fit=False):
        node = field(key)
        if not fit:
            node.fill(str(target))
            node.blur()
        state = node.evaluate("""e => {
            const bar = e.closest('.ed-control').querySelector('input[type=range]')
            if (!bar) throw new Error('Slider not found. Check whether UI locators changed.')
            return {value:e.valueAsNumber, valid:e.checkValidity(), slider:bar.valueAsNumber,
                    sliderMax:Number(bar.max)}
        }""")
        ok = state['valid'] and all(isinstance(state[k], (float, int)) and
                                    math.isclose(state[k], target, abs_tol=1e-6)
                                    for k in ('value', 'slider'))
        print('Windows' if desktop else 'Android', 'fit' if fit else 'input',
              key, target, state, 'PASS' if ok else 'FAIL', flush=True)
        results.append(ok)

    compare('height', 3.75)
    compare('height', 15)
    compare('width', 5)
    compare('scale', 8)
    compare('scale', 1)
    compare('height', 65)
    compare('height', 1)
    API['action'](studio, 'fit')
    compare('height', 65, fit=True)
    compare('width', 1, fit=True)
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk', type=Path)
    parser.add_argument('portable', type=Path)
    args = parser.parse_args()
    results = []
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROME'))
        try:
            for desktop, package in ((False, args.apk), (True, args.portable)):
                with API['session'](browser, package.resolve(strict=True), desktop,
                                    Path(tmp), 'dimensions') as page:
                    results.extend(exercise(page, desktop))
        finally:
            browser.close()
    print(sum(results), '/', len(results), 'checks passed')
    return 0 if all(results) else 1


if __name__ == '__main__':
    sys.exit(main())
