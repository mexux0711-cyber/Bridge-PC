"""Exercise exact time editing and protected channels through the real workshop.

Run with python -B v3/animation-maintenance.py APK portable.zip and CHROME.
These are isolated Chromium profiles with simulated mobile file delivery.
"""
from pathlib import Path
import argparse
import json
import os
import runpy
import tempfile

from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
qa = runpy.run_path(str(ROOT / 'v3/animation-browser.py'))
ui, change, wait = qa['ui'], qa['change'], qa['wait_frame']
name = 'animation.brisa.brisa.probe'
path = 'RP/animations/brisa_probe.animation.json'


def open_probe(page, pc, head, assign=True):
    studio = qa['enter'](page, pc, qa['base'])
    clip = {'animation_length': 2, 'bones': {'head': head}}
    raw = ('// Keep these key times\r\n' + json.dumps({
        'format_version': '1.8.0', 'animations': {name: clip}
    }) + '\r\n').encode()
    with page.expect_file_chooser() as event:
        ui['action'](studio, 'animation-import')
    event.value.set_files({'name': Path(path).name, 'mimeType': 'application/json', 'buffer': raw})
    idle = ui['field'](studio, 'idle')
    idle.locator(f'option[value="{name}"]').wait_for(state='attached')
    if assign:
        idle.select_option(name)
        ui['action'](studio, 'edit-idle')
    else:
        library = ui['field'](studio, 'project-clip')
        library.locator('xpath=ancestor::details/summary').click()
        library.select_option(name)
        ui['action'](studio, 'animation-edit')
    qa['select_head'](page, pc, studio)
    page.set_default_timeout(10000)
    return studio, lambda key: qa['control'](studio, key), raw


def saved(page, pc, studio, out, label):
    qa['control'](studio, 'review').click()
    reviewed = qa['save'](page, studio, out, label, path, qa['original'])
    ui['workshop'](page, 'Proyectos')
    files = ui['unpack'](ui['export'](page, pc, '.brproject'))
    assert files[path] == reviewed
    assert files[ui['MOTION']] == qa['original'][ui['MOTION']]
    return files


def close_keys(browser, source, pc, out, label):
    early = '0.7999999999999999'
    head = {'rotation': {'0.125': [0, 0, 0], early: [0, 17, 0],
                         '0.80': [0, 20, 0], '1.00': [0, 50, 0]}}
    prompt = ('Replace occupied keys? (1)\nhead · Rotate' if pc else
              '¿Reemplazar las claves ocupadas? (1)\nhead · Girar')
    prompt += ' · 1.00 s\n[0,50,0] → [0,20,0]'
    with ui['session'](browser, source, pc, out, label, cancel_confirms=[prompt]) as page:
        studio, tool, raw = open_probe(page, pc, head)
        studio.locator('[data-motion=key][data-time="0.125"]').click()
        tool('grid').select_option('12')
        for key, t in [('ArrowRight', 1.125), ('ArrowLeft', .125)]:
            for _ in range(12):
                tool('rotation').press(key)
            assert page.evaluate('preview.playback().time') == t
        tool('grid').select_option('30')
        change(tool('time'), '.80')
        nearby = tool('nearby')
        expect(nearby).to_be_visible()
        assert nearby.input_value() == '0.80'
        assert all(any(t in option for option in nearby.locator('option').all_text_contents())
                   for t in ['0.80', early, '[0,17,0]', '[0,20,0]'])
        nearby.select_option(early)
        assert qa['values'](studio)[1] == 17 and page.evaluate('preview.playback().time') == float(early)
        nearby.select_option('0.80')
        assert qa['values'](studio)[1] == 20
        studio.locator('button[data-motion=copy]').click()
        for _ in range(6):
            tool('rotation').press('ArrowRight')
        assert page.evaluate('preview.playback().time') == 1
        tool('paste').click()
        expect(tool('undo')).to_be_disabled()
        assert qa['values'](studio)[1] == 50
        change(tool('time'), early)
        change(tool('axis-1'), 27)
        for action, y in [('undo', 17), ('redo', 27)]:
            tool(action).click()
            wait(page)
            assert qa['values'](studio)[1] == y
            assert nearby.input_value() == early
        files = saved(page, pc, studio, out, label)
        assert files[path] == raw.replace(b'[0, 17, 0]', b'[0, 27, 0]')
        compiled = ui['unpack'](ui['export'](page, pc, '.mcaddon'))
        assert json.loads(compiled['Brisa '+path]) == json.loads(files[path].split(b'\n', 1)[1])
        desc = json.loads(compiled['Brisa '+ui['RP']])['minecraft:client_entity']['description']
        assert desc['animations']['idle'] == name and 'custom' not in desc['animations']
        motion = json.loads(compiled['Brisa '+ui['MOTION']])['animation_controllers']
        assert motion[desc['animations']['bridge_motion']]['states']['idle']['animations'] == ['idle']
        print('PASS', label, 'close keys, exact off-grid stepping, cancelled paste, JSONC, undo/redo, compiled routes', flush=True)


def relative(browser, source, pc, out, label):
    head = {'relative_to': {'rotation': 'entity'}, 'position': [1, 2, 3]}
    with ui['session'](browser, source, pc, out, label) as page:
        studio, tool, _ = open_probe(page, pc, head, assign=False)
        change(tool('time'), .5)
        for key in ['axis-1', 'add', 'reset', 'reset-pose']:
            expect(tool(key)).to_be_disabled()
        assert page.evaluate("preview.scene('edit').onDrag===null")
        tool('rotation').press('i')
        expect(tool('undo')).to_be_disabled()
        tool('position').click()
        tool('reset-pose').click()
        tool('undo').click()
        tool('pose').click()
        tool('rotation').click()
        tool('paste').click()
        tool('close-loop').click()
        expect(tool('axis-1')).to_be_disabled()
        tool('scale').click()
        change(tool('axis-1'), 2)
        expect(tool('use')).to_have_value('')
        files = saved(page, pc, studio, out, label)
        assert files[ui['RP']] == qa['original'][ui['RP']]
        result = json.loads(files[path].split(b'\n', 1)[1])['animations'][name]['bones']['head']
        assert result == {'relative_to': head['relative_to'], 'position': {
            '0': [1, 2, 3], '0.5': [1, 2, 3], '2': [1, 2, 3]
        }, 'scale': {'2': [1, 2, 1]}}, result
        print('PASS', label, 'relative lock, reset, paste pose, close loop, scale and unassigned save', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk', type=Path)
    parser.add_argument('portable', type=Path)
    args = parser.parse_args()
    if not __debug__:
        raise RuntimeError('Run without -O')
    with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ['CHROME'])
        for desktop, package, platform in [(False, args.apk, 'android'), (True, args.portable, 'windows')]:
            for test in [close_keys, relative]:
                test(browser, package, desktop, Path(tmp), platform+'-'+test.__name__)
        browser.close()
