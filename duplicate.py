"""Replay the Beta 20.1 duplicate regression on the Android and Windows editors.

Run python -B duplicate.py candidate.apk portable.zip with CHROME set.
The editor runs in isolated Chromium profiles with simulated host file delivery.
"""
import argparse
import json
import os
from pathlib import Path
import runpy
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


probe = runpy.run_path(str(Path(__file__).resolve().parent / 'v3/animation-maintenance.py'))
ui, qa = probe['ui'], probe['qa']
change, wait = probe['change'], probe['wait']
path, clip = probe['path'], probe['name']
source_time = '0.2916666666666667'
initial = {'0.125': [0, 0, 0], '0.375': [0, 30, 0]}
expected = {**initial, source_time: [0, 14, 0], '0.375': [0, 14, 0]}


def check(browser, package, desktop, out):
    label = 'windows' if desktop else 'android'
    message = ('Replace occupied keys? (1)\nhead · Rotate' if desktop else
               '¿Reemplazar las claves ocupadas? (1)\nhead · Girar')
    message += ' · 0.375 s\n[0,30,0] → [0,14,0]'
    with ui['session'](browser, package, desktop, out, label,
                       cancel_confirms=[message], accept_confirms=[message]) as page:
        studio, tool, original = probe['open_probe'](page, desktop, {'rotation': initial})
        tool('grid').select_option('12')
        change(tool('time'), .125)
        for _ in range(2):
            tool('rotation').press('ArrowRight')
        change(tool('axis-1'), 14)

        def state():
            wait(page)
            return (page.evaluate('preview.playback().time'), qa['values'](studio),
                    tool('key').evaluate_all("""nodes=>nodes.map(n=>[
                        n.dataset.time,n.getAttribute('aria-pressed')==='true'])"""),
                    tool('undo').is_enabled(), tool('redo').is_enabled())

        before = state()
        assert before == (float(source_time), [0, 14, 0], [
            ['0.125', False], [source_time, True], ['0.375', False]], True, False), before
        tool('duplicate').click()
        cancelled = state()
        assert cancelled == before, (label, before, cancelled)
        # A second identical prompt verifies that cancellation retained the
        # original target value, the exact source selection and its frame phase.
        tool('duplicate').click()
        after = state()
        assert after == (.375, [0, 14, 0], [
            ['0.125', False], [source_time, False], ['0.375', True]], True, False), after
        tool('undo').click()
        qa['inspect_pose'](page, studio, .375, [0, 30, 0])
        qa['inspect_pose'](page, studio, float(source_time), [0, 14, 0])
        # There were exactly two edits. Cancelling must not add an undo entry.
        tool('undo').click()
        expect(tool('undo')).to_be_disabled()
        expect(tool('key')).to_have_count(2)
        qa['inspect_pose'](page, studio, .375, [0, 30, 0])
        tool('redo').click()
        qa['inspect_pose'](page, studio, float(source_time), [0, 14, 0])
        tool('redo').click()
        expect(tool('redo')).to_be_disabled()
        qa['inspect_pose'](page, studio, .375, [0, 14, 0])
        tool('review').click()
        reviewed = qa['save'](page, studio, out, label, path, qa['original'])
        ui['workshop'](page, 'Proyectos')
        backup = ui['export'](page, desktop, '.brproject')
        files = ui['unpack'](backup)
        assert files[path] == reviewed and reviewed.splitlines()[0] == original.splitlines()[0]
        assert files[ui['MOTION']] == qa['original'][ui['MOTION']]
        project = json.loads(files[path].split(b'\n', 1)[1])
        resources = ui['unpack'](qa['resource_pack'](page, desktop))
        compiled = json.loads(resources[path.removeprefix('RP/')])
        for kind, doc in (('brproject', project), ('mcpack', compiled)):
            keys = doc['animations'][clip]['bones']['head']['rotation']
            assert keys == expected, (kind, keys)
            print(label, kind, keys, flush=True)
        assert project == compiled
    with ui['session'](browser, package, desktop, out, label+'-reopen') as page:
        studio = qa['enter'](page, desktop, backup)
        expect(ui['field'](studio, 'idle')).to_have_value(clip)
        ui['action'](studio, 'edit-idle')
        qa['select_head'](page, desktop, studio)
        expect(qa['control'](studio, 'key')).to_have_count(3)
        for time, value in expected.items():
            qa['inspect_pose'](page, studio, float(time), value)
    print('PASS', label, 'cancel, replace, two undo/redo steps, review, backup, RP and reopen', flush=True)


if __name__ == '__main__':
    if not __debug__:
        raise RuntimeError('Run without -O')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk', type=Path)
    parser.add_argument('portable', type=Path)
    args = parser.parse_args()
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ['CHROME'])
        try:
            for desktop, package in enumerate((args.apk, args.portable)):
                check(browser, package.resolve(strict=True), bool(desktop), Path(tmp))
        finally:
            browser.close()
