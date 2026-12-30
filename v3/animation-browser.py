"""Create, import and edit Brisa animations in fresh offline editor profiles.

python -B v3/animation-browser.py [app/assets | APK] [desktop assets | portable ZIP]
python -B v3/animation-browser.py APK ZIP --interactions

CHROME names Chromium or Edge. All project changes, saves, imports and exports
use actual workshop controls. Observe the mounted viewport to locate a visible
bone and check its clock and camera. Android's picker and delivery are simulated.
This tests the shipped web editor, not a native host or the Bedrock runtime.
"""
import argparse
import json
from math import isclose
import os
from pathlib import Path
import runpy
from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
ui = runpy.run_path(str(ROOT/'v3/entity-browser.py'))
base = (ROOT/'examples/Brisa.brproject').read_bytes()
original = ui['unpack'](base)
fixture = ROOT/'v3/fixtures/brisa_look.animation.json'
ident = 'animation.brisa.brisa.look_around'
client = ui['RP']
motion = ui['MOTION']
canvas = '.sev-canvas'


def control(studio, name):
    return studio.locator('[data-motion="'+name+'"]')


def change(field, value):
    field.fill(str(value))
    field.blur()


def enter(page, desktop, project):
    studio = ui['start'](page, desktop, project)
    # Record the normal mount result. Never replace a scene, model, clock,
    # picker, input handler or calculation with a mock.
    page.evaluate("""() => {
        const mount = SuperiorEntityView.mount;
        SuperiorEntityView.mount = (...args) => window.preview = mount(...args);
    }""")
    studio.locator('[data-actor="brisa:brisa"]').click()
    ui['panel'](studio, 'animation')
    expect(ui['field'](studio, 'walk')).to_have_value('animation.brisa.brisa.walk')
    return studio


def import_clip(page, studio):
    with page.expect_file_chooser() as event:
        ui['action'](studio, 'animation-import')
    event.value.set_files(str(fixture))
    idle = ui['field'](studio, 'idle')
    idle.locator('option[value="'+ident+'"]').wait_for(state='attached')
    idle.select_option(ident)
    expect(idle).to_have_value(ident)
    ui['action'](studio, 'review')


def camera(page):
    return page.evaluate("['yaw','pitch','dx','dy','zoom'].map(k => preview.scene(k))")


def wait_frame(page):
    page.evaluate('new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok(true))))')


def select_head(page, desktop, studio):
    # Choose a solid patch inside the head in the live depth buffer. Never
    # infer which joint is in front from the model's file order.
    control(studio, 'time').wait_for()
    if not studio.locator('[data-motion=bone][data-bone=body]').is_visible():
        control(studio, 'bones').click()
    studio.locator('[data-motion=bone][data-bone=body]').click()
    assert page.evaluate('preview.scene("edit").bone') == 'body'
    frame = studio.locator(canvas)
    frame.scroll_into_view_if_needed()
    wait_frame(page)
    point = frame.evaluate("""el=>{
        const w=el.clientWidth, h=el.clientHeight;
        for(const d of [8,4,1])for(let y=d;y<h-d;y+=3)for(let x=d;x<w-d;x+=3)
            if([[0,0],[d,0],[-d,0],[0,d],[0,-d]].every(([i,j])=>preview.pick(x+i,y+j)==='head'))
                return {x,y};
    }""")
    assert point, 'No visible head in the mounted viewer'
    (frame.click if desktop else frame.tap)(position=point)
    page.wait_for_function("preview.scene('edit')?.bone==='head'", timeout=4000)
    expect(studio.locator('[data-motion=bone][data-bone=head]')).to_have_attribute('aria-pressed', 'true')
    wait_frame(page)


def values(studio):
    return [float(control(studio, 'axis-'+str(i)).input_value().replace(',', '.')) for i in range(3)]


def inspect_pose(page, studio, t, expected):
    change(control(studio, 'time'), t)
    wait_frame(page)
    actual = values(studio)
    assert all(isclose(v, w, abs_tol=1e-5) for v, w in zip(actual, expected)), (t, actual, expected)
    info = page.evaluate('preview.playback()')
    assert not info['running'] and isclose(info['time'], t, abs_tol=1e-9), info


def guided(page, desktop, studio, out, step):
    ui['field'](studio, 'new-motion').select_option('guide')
    ui['action'](studio, 'animation-create')
    select_head(page, desktop, studio)
    def advance():
        control(studio, 'guide-next').click()
    advance()
    inspect_pose(page, studio, 0, [0, 0, 0])
    control(studio, 'guide-back').click()
    advance()
    advance()
    inspect_pose(page, studio, .5, [0, 0, 0])
    change(control(studio, 'axis-1'), 20)
    assert values(studio) == [0, 20, 0]
    ui['capture'](page, out, step+'-head')
    advance()
    inspect_pose(page, studio, 1, [0, 20, 0])
    # Scrubbing before Loop must still close the animation at its end.
    inspect_pose(page, studio, .3, [0, 12, 0])
    advance()
    page.wait_for_function('preview.playback().running && preview.playback().time>0', timeout=5000)
    advance()
    expect(control(studio, 'use')).to_have_value('idle')
    expect(studio.locator('[data-motion=key][data-time="1"]')).to_have_count(1)
    expect(studio.locator('[data-motion=key][data-time="0.3"]')).to_have_count(0)
    for t, y in ((0, 0), (.25, 10), (.5, 20), (.75, 10), (1, 0)):
        inspect_pose(page, studio, t, [0, y, 0])
    assert page.evaluate('preview.playback().loop')
    change(control(studio, 'time'), .85)
    control(studio, 'play').click()
    page.wait_for_function('preview.playback().running && preview.playback().time<.5', timeout=4000)
    control(studio, 'play').click()
    assert not page.evaluate('preview.playback().running')
    control(studio, 'use').select_option('idle')
    control(studio, 'review').click()


def edit(page, desktop, studio, out, step):
    ui['action'](studio, 'edit-idle')
    select_head(page, desktop, studio)
    inspect_pose(page, studio, .725, [-4, 20, -5.5])
    inspect_pose(page, studio, .8, [-5, 22, -6])
    before = camera(page)
    frame = studio.locator(canvas)
    frame.hover()
    page.mouse.wheel(0, -85)
    page.wait_for_function('z => preview.scene("zoom")!==z', arg=before[-1], timeout=3000)
    framing = camera(page)
    change(control(studio, 'axis-1'), 30)
    for key, y in [(None, 30), ('undo', 22), ('redo', 30)]:
        if key:
            control(studio, key).click()
        wait_frame(page)
        assert values(studio) == [-5, y, -6], (key, values(studio))
        assert camera(page) == framing
        assert page.evaluate("preview.playback().time===.8 && preview.scene('edit').bone==='head'")
    ui['capture'](page, out, step+'-edit')
    inspect_pose(page, studio, .5, [-.5, 10.5, -3])
    inspect_pose(page, studio, .725, [-4, 24, -5.5])
    inspect_pose(page, studio, 1.85, [-2, -16, 4])
    control(studio, 'review').click()


def save(page, studio, out, step, path, before):
    studio.locator('[data-action="apply"]').wait_for(timeout=8000)
    diffs = studio.locator('details.ed-review')
    changed = diffs.locator('summary').all_inner_texts()
    assert not any('BP/' in p for p in changed), changed
    match = diffs.filter(has_text=path)
    match.locator('summary').click()
    match.locator('pre').first.wait_for()
    previews = match.locator('pre').all_text_contents()
    if path in before:
        assert len(previews) == 2 and previews[0] == before[path].decode('utf8'), changed
    else:
        assert len(previews) == 1, changed
    ui['capture'](page, out, step+'-review')
    ui['action'](studio, 'apply')
    studio.locator('[data-action="done"]').wait_for(timeout=15000)
    ui['action'](studio, 'done')
    studio.wait_for(state='detached')
    return previews[-1].encode('utf8')


def reopen(page, desktop, studio, case):
    ui['action'](studio, 'edit-idle')
    select_head(page, desktop, studio)
    if case == 'guided':
        inspect_pose(page, studio, .5, [0, 20, 0])
    else:
        inspect_pose(page, studio, .8, [-5, 30, -6])
        inspect_pose(page, studio, .725, [-4, 24, -5.5])
    page.keyboard.press('Escape')
    control(studio, 'time').wait_for(state='detached')
    ui['action'](studio, 'close')
    studio.wait_for(state='detached')


def resource_pack(page, desktop):
    label = 'RP · .mcpack'
    if not desktop:
        return ui['transfer9'].export(page, label, '.mcpack')['buffer']
    with page.expect_download() as download:
        ui['transfer9'].tap(page.locator(ui['WORKSHOP']), label)
    doc = download.value
    assert doc.suggested_filename.endswith('.mcpack') and not doc.failure()
    return doc.path().read_bytes()


def drag_ring(page, studio, cancel):
    """Find the green Y badge on the real canvas and move its rotation arc."""
    frame = studio.locator(canvas)
    frame.focus()
    wait_frame(page)
    x, y = frame.evaluate("""el=>{
        const {width:w,height:h} = el;
        const rgb=el.getContext('2d').getImageData(0,0,w,h).data;
        const points=[];
        for(let i=0;i<rgb.length;i+=4)
            if(rgb[i]===118&&rgb[i+1]===226&&rgb[i+2]===164)
                points.push([i/4%w,Math.floor(i/4/w)]);
        if(!points.length)throw Error('Y rotation ring not drawn');
        const r=el.getBoundingClientRect();
        // Rightmost part of the green ring is the axis badge.
        const right=Math.max(...points.map(p=>p[0]));
        const badge=points.filter(([x])=>x>right-10);
        const mean=i=>badge.reduce((v,p)=>v+p[i],0)/badge.length;
        return [r.x+r.width*mean(0)/w,r.y+r.height*mean(1)/h];
    }""")
    before = camera(page)
    page.mouse.move(x, y)
    page.mouse.down()
    try:
        page.mouse.move(x-4, y-15, steps=4)
        assert abs(values(studio)[1]) > 1, values(studio)
        if cancel:
            page.keyboard.press('Escape')
    finally:
        page.mouse.up()
    assert camera(page) == before


def split_key(browser, sources, out, pc):
    """A temporary edit belongs to one side of a discontinuous key."""
    step = ('windows' if pc else 'android')+'-split'
    name, path = 'animation.brisa.brisa.split', 'RP/animations/brisa_split.animation.json'
    sides = {'pre': [1, 2, 3], 'post': [4, 5, 6]}
    track = {'0': [0, 0, 0], '0.50': sides, '1': [0, 0, 0]}
    clip = {'animation_length': 1, 'bones': {'head': {'rotation': track}}}
    doc = {'format_version': '1.8.0', 'animations': {name: clip}}
    with ui['session'](browser, sources[pc], pc, out, step) as page:
        studio = enter(page, pc, base)
        with page.expect_file_chooser() as event:
            ui['action'](studio, 'animation-import')
        event.value.set_files({'name': Path(path).name, 'mimeType': 'application/json',
                               'buffer': json.dumps(doc).encode()})
        idle = ui['field'](studio, 'idle')
        idle.locator(f'option[value="{name}"]').wait_for(state='attached')
        idle.select_option(name)
        expect(idle).to_have_value(name)
        ui['action'](studio, 'edit-idle')
        select_head(page, pc, studio)
        inspect_pose(page, studio, .5, sides['post'])
        side = control(studio, 'side')
        side.select_option('pre')
        assert values(studio) == sides['pre']
        control(studio, 'auto').uncheck()
        change(control(studio, 'axis-1'), 17)
        expect(side).to_be_disabled()
        control(studio, 'track').first.click()
        expect(side).to_have_value('pre')
        expect(side).to_be_disabled()
        assert values(studio) == [1, 17, 3]
        control(studio, 'add').click()
        expect(side).to_be_enabled()
        side.select_option('post')
        assert values(studio) == sides['post']
        side.select_option('pre')
        assert values(studio) == [1, 17, 3]
        control(studio, 'review').click()
        reviewed = save(page, studio, out, step, path, original)
        ui['workshop'](page, 'Proyectos')
        saved = ui['unpack'](ui['export'](page, pc, '.brproject'))
        sides['pre'][1] = 17
        assert saved[path] == reviewed and json.loads(saved[path]) == doc
        print('PASS', step, 'temporary pre edit preserved post and original key time', flush=True)
        return {'step': step, 'clip': ui['digest'](reviewed)}


def interactions(browser, sources, out, pc):
    """Additional UI pass. A reduced viewport models space taken by a keyboard."""
    step = ('windows' if pc else 'android')+'-interactions'
    print(step, flush=True)
    rotate = 'Rotate' if pc else 'Girar'
    item = ' (1)\nhead · '+rotate+' · 1 s'
    collision = 'Replace occupied keys?' if pc else '¿Reemplazar las claves ocupadas?'
    shorten = ('Shorten and remove these keys? Cancel to keep the current duration.' if pc
               else '¿Acortar y eliminar estas claves? Cancela para conservar la duración.')
    prompts = [collision+item+'\n[0,0,0] → [0,20,0]', shorten+item]
    with ui['session'](browser, sources[pc], pc, out, step, cancel_confirms=prompts) as page:
        studio = enter(page, pc, base)
        ui['action'](studio, 'animation-create')
        select_head(page, pc, studio)
        page.set_default_timeout(7500)
        def tool(key):
            return control(studio, key)
        def key(t):
            return studio.locator(f'[data-motion=key][data-time="{t}"]')
        def shortcut(keys):
            tool('rotation').press(keys)
        drag_ring(page, studio, True)
        assert values(studio) == [0, 0, 0]
        expect(tool('key')).to_have_count(0)
        expect(tool('undo')).to_be_disabled()
        drag_ring(page, studio, False)
        expect(tool('key')).to_have_count(1)
        tool('undo').click()
        expect(tool('key')).to_have_count(0)
        expect(tool('undo')).to_be_disabled()
        tool('add').click()
        change(tool('time'), '0.5' if pc else '0,5')
        change(tool('axis-1'), '20' if pc else '20,0')
        tool('close-loop').click()
        expect(tool('key')).to_have_count(3)
        inspect_pose(page, studio, .5, [0, 20, 0])
        # Cancel the real collision and duration dialogs and verify the clip.
        key(.5).click()
        shortcut('Control+c')
        key(1).click()
        shortcut('Control+v')
        inspect_pose(page, studio, 1, [0, 0, 0])
        change(tool('duration'), '.75')
        expect(tool('duration')).to_have_value('1')
        expect(tool('key')).to_have_count(3)
        key(0).click()
        key(.5).click(modifiers=['Shift'])
        expect(studio.locator('[data-motion=key][aria-pressed=true]')).to_have_count(2)
        shortcut('Control+c')
        change(tool('time'), .25)
        shortcut('Control+v')
        expect(tool('key')).to_have_count(5)
        key(.75).click()
        assert values(studio) == [0, 20, 0]
        shortcut('Control+z')
        expect(tool('key')).to_have_count(3)
        tool('grid').select_option('20')
        key(.5).click()
        shortcut('ArrowRight')
        expect(tool('time')).to_have_value('0.55')
        # Move one diamond along the time axis. Exactly one undo restores the
        # previous key, with no resampled, duplicate or intermediate points.
        start, end = key(.5).bounding_box(), key(1).bounding_box()
        x = start['x']+start['width']/2
        y = start['y']+start['height']/2
        for cancel in (True, False):
            page.mouse.move(x, y)
            page.mouse.down()
            try:
                page.mouse.move(x+(end['x']-start['x'])*.3, y, steps=4)
                assert key(.5).evaluate('el=>el.getBoundingClientRect().x') > start['x']+4
                if cancel:
                    page.keyboard.press('Escape')
            finally:
                page.mouse.up()
            if cancel:
                expect(tool('time')).to_have_value('0.55')
                expect(key(.5)).to_have_count(1)
                expect(key(.65)).to_have_count(0)
                expect(tool('key')).to_have_count(3)
                assert isclose(key(.5).bounding_box()['x'], start['x'], abs_tol=1)
        expect(key(.65)).to_have_count(1)
        expect(key(.5)).to_have_count(0)
        tool('undo').click()
        expect(key(.5)).to_have_count(1)
        expect(key(.65)).to_have_count(0)
        inspect_pose(page, studio, .55, [0, 18, 0])
        # Zooming and scrolling should not change timing or resample keys.
        scroll = studio.locator('.ak-scroll')
        tool('zoom-in').click()
        assert scroll.evaluate('el=>el.scrollWidth > el.clientWidth')
        scroll.hover()
        left = scroll.evaluate('el=>el.scrollLeft')
        page.mouse.wheel(120, 0)
        page.wait_for_function('([el,x])=>el.scrollLeft>x', arg=[scroll.element_handle(), left], timeout=2500)
        expect(tool('time')).to_have_value('0.55')
        tool('zoom-out').click()
        wait_frame(page)
        expect(tool('key')).to_have_count(3)
        tool('auto').uncheck()
        change(tool('time'), .25)
        change(tool('axis-1'), 60)
        expect(tool('save-pose')).to_be_visible()
        change(tool('time'), .8)
        assert page.evaluate('preview.playback().time') == .25
        tool('back').click()
        assert values(studio) == [0, 60, 0]
        tool('discard').click()
        inspect_pose(page, studio, .25, [0, 10, 0])
        change(tool('axis-1'), 35)
        tool('save-pose').click()
        expect(tool('key')).to_have_count(4)
        tool('undo').click()
        expect(tool('key')).to_have_count(3)
        if not pc:
            for label, width, height in [('landscape', 808, 390), ('compact', 360, 640),
                                          ('reduced', 360, 410), ('portrait', 390, 808)]:
                if label == 'reduced':
                    tool('axis-1').focus()
                page.set_viewport_size({'width': width, 'height': height})
                wait_frame(page)
                expect(tool('review')).to_be_in_viewport()
                expect(tool('time')).to_be_in_viewport()
                assert values(studio) == [0, 10, 0]
                ui['capture'](page, out, step+'-'+label)
                if label == 'reduced':
                    tool('axis-1').blur()
        else:
            ui['capture'](page, out, step)
        # An unassigned save must not rewrite client aliases or the controller.
        expect(tool('use')).to_have_value('')
        tool('review').click()
        path = 'RP/animations/brisa_look_around.animation.json'
        reviewed = save(page, studio, out, step, path, original)
        ui['workshop'](page, 'Proyectos')
        saved = ui['unpack'](ui['export'](page, pc, '.brproject'))
        assert reviewed == saved[path]
        assert all(saved[p] == original[p] for p in original if p.startswith(('RP/', 'BP/')))
        verify_clip(page, reviewed, 'guided', False)
        print('PASS', step, 'gestures, history, confirmations, selection, temporary pose and unassigned save', flush=True)
        return {'step': step, 'cancelled': prompts, 'clip': ui['digest'](reviewed)}


def verify_clip(page, raw, case, edited):
    doc = json.loads(raw)
    clip = doc['animations'][ident]
    assert doc['format_version'] == '1.8.0' and clip['loop'] is True
    if case == 'imported':
        expected = json.loads(fixture.read_bytes())
        bones = expected['animations'][ident]['bones']
        assert len(bones) == 5 and sum(len(track) for item in bones.values() for track in item.values()) == 39
        if edited:
            bones['head']['rotation']['0.80'][1] = 30
        assert doc == expected, 'The imported animation changed outside head Y at 0.80 s'
        samples = [(.5, 10.5), (.725, 24 if edited else 20), (.8, 30 if edited else 22), (1.85, -16)]
    else:
        assert clip['animation_length'] == 1 and set(clip['bones']) == {'head'}, clip
        rotation = clip['bones']['head']['rotation']
        assert len(rotation) == 3 and {float(t): v for t, v in rotation.items()} == {
            0: [0, 0, 0], .5: [0, 20, 0], 1: [0, 0, 0]}, rotation
        samples = [(0, 0), (.25, 10), (.5, 20), (.75, 10), (1, 0)]
    # Use the actual viewer evaluator again, this time from saved file bytes.
    actual = page.evaluate("""([clip,times]) => times.map(t =>
        SuperiorEntityView.evaluate(clip,'head','rotation',t)[1])""",
                           [clip, [t for t, y in samples]])
    assert all(isclose(x, y, abs_tol=1e-8) for x, (t, y) in zip(actual, samples)), (samples, actual)
    return samples


def verify_packages(source, addon, rp, path):
    # The only new gameplay file should be the RP clip. Compare all other
    # pack paths to the unmodified example, not just a list of known keys.
    pack = {p for p in original if p.startswith(('RP/', 'BP/'))} | {path}
    assert {p for p in source if p.startswith(('RP/', 'BP/'))} == pack
    for key in pack - {path, client}:
        assert source[key] == original[key], key
    expected = json.loads(original[client])
    expected['minecraft:client_entity']['description']['animations']['idle'] = ident
    assert json.loads(source[client]) == expected
    assert set(addon) == {'Brisa '+k for k in pack}, sorted(addon)
    assert set(rp) == {k[3:] for k in pack if k.startswith('RP/')}, sorted(rp)
    states = json.loads(original[motion].replace(b' && ', b'&&'))['animation_controllers']
    for compiled in ({k.removeprefix('Brisa '): v for k, v in addon.items()},
                     {'RP/'+k: v for k, v in rp.items()}):
        assert json.loads(compiled[client]) == expected
        assert json.loads(compiled[motion])['animation_controllers'] == states
        for key in (ui['ANIM'], ui['GEO'], path):
            assert json.loads(compiled[key]) == json.loads(source[key]), key
        if ui['BP'] in compiled:
            assert json.loads(compiled[ui['BP']]) == json.loads(original[ui['BP']])
        for key in (p for p in pack if p.startswith('RP/textures/')):
            assert compiled[key] == original[key]
        assert json.loads(compiled['RP/manifest.json'])['header']['uuid'] == json.loads(original['RP/manifest.json'])['header']['uuid']


def trip(browser, sources, out, case, first_pc):
    backup = base
    prefix = ('windows' if first_pc else 'android')+'-'+case
    path = 'RP/animations/'+('brisa_look_around.animation.json' if case == 'guided' else fixture.name)
    reports = []
    for i, pc in enumerate((first_pc, not first_pc, first_pc)):
        step = prefix+'-'+str(i+1)
        print(step, 'Windows' if pc else 'Android', flush=True)
        previous = ui['unpack'](backup)
        with ui['session'](browser, sources[pc], pc, out, step) as page:
            studio = enter(page, pc, backup)
            if i:
                expect(ui['field'](studio, 'idle')).to_have_value(ident)
            if not i:
                if case == 'guided':
                    guided(page, pc, studio, out, step)
                else:
                    import_clip(page, studio)
            elif case == 'imported' and i == 1:
                edit(page, pc, studio, out, step)
            else:
                reopen(page, pc, studio, case)
            changed = not i or (case == 'imported' and i == 1)
            proposal = save(page, studio, out, step, path, previous) if changed else None
            ui['workshop'](page, 'Proyectos')
            backup = ui['export'](page, pc, '.brproject')
            addon = ui['export'](page, pc, '.mcaddon')
            rp = resource_pack(page, pc)
            raw = ui['unpack'](backup)
            if not changed:
                assert raw == previous, sorted(k for k in raw.keys() | previous.keys() if raw.get(k) != previous.get(k))
            else:
                assert raw[path] == proposal, 'Reviewed and written animation differ'
                if case == 'imported' and i:
                    assert raw[path] == previous[path].replace(b'[-5, 22, -6]', b'[-5, 30, -6]')
            checks = verify_clip(page, raw[path], case, i > 0)
            verify_packages(raw, ui['unpack'](addon), ui['unpack'](rp), path)
            outputs = {'.brproject': backup, '.mcaddon': addon, '.mcpack': rp}
            if i == 2:
                for suffix, content in outputs.items():
                    (out/(prefix+'-Brisa'+suffix)).write_bytes(content)
            report = {'step': step, 'profile': 'windows' if pc else 'android',
                      'checks': checks, 'path': path, 'id': ident, 'clip': ui['digest'](raw[path]),
                      'artifacts': {k: ui['digest'](v) for k, v in outputs.items()}}
            reports.append(report)
            print('PASS', step, path, checks, flush=True)
    return reports


def main():
    if not __debug__:
        raise SystemExit('Keep assertions enabled')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('android', type=Path, nargs='?', default=ROOT/'app/assets')
    parser.add_argument('desktop', type=Path, nargs='?', default=ROOT/'app/assets')
    parser.add_argument('--out', type=Path, default=ROOT/'build/qa20/browser')
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--case', choices=['guided', 'imported'])
    mode.add_argument('--interactions', action='store_true', help='Run the gesture and cancellation suite instead')
    parser.add_argument('--first', choices=['android', 'windows'])
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    sources = [p.resolve(strict=True) for p in (args.android, args.desktop)]
    cases = [args.case] if args.case else ['guided', 'imported']
    starts = [args.first == 'windows'] if args.first else [False, True]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROME'))
        try:
            report = {'browser': browser.version, 'deviceVerified': False, 'runtimeVerified': False,
                      'inputs': [{'name': p.name, **ui['digest'](p.read_bytes())} if p.is_file()
                                 else 'prepared assets' for p in sources], 'trips': []}
            if args.interactions:
                report['interactions'] = [interactions(browser, sources, args.out, pc) for pc in starts]
                report['split'] = [split_key(browser, sources, args.out, pc) for pc in starts]
            for case in ([] if args.interactions else cases):
                for pc in starts:
                    report['trips'].append(trip(browser, sources, args.out, case, pc))
                if len(starts) == 2:
                    assert report['trips'][-1][-1]['clip'] == report['trips'][-2][-1]['clip']
                    # Archive headers may contain different creation times.
                    # Compare every payload path and byte in both directions.
                    for suffix in ('.brproject', '.mcaddon', '.mcpack'):
                        left, right = [ui['unpack']((args.out/(name+'-'+case+'-Brisa'+suffix)).read_bytes())
                                       for name in ('android', 'windows')]
                        assert left == right, (case, suffix, sorted(
                            p for p in left.keys() | right.keys() if left.get(p) != right.get(p)))
        finally:
            browser.close()
    name = '-'.join(filter(None, ('animation', 'interactions' if args.interactions else args.case, args.first)))+'.json'
    (args.out/name).write_text(json.dumps(report, indent=2)+'\n', encoding='utf8')
    print('Interactions passed.' if args.interactions else f"{len(report['trips'])} animation round trips passed.", args.out)


if __name__ == '__main__':
    main()
