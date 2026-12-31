"""Build and exchange Brisa through the two workshop UIs in fresh Chromium profiles.

python v3/entity-browser.py [app/assets | APK] [desktop assets | portable ZIP]
The default runs both viewport and locale profiles against the prepared assets.
The Android host opens the workshop and receives bytes through a simulated picker.
No test code creates entities, edits project files or invokes the compiler directly.
"""
import argparse
from base64 import b64decode
from contextlib import contextmanager
from hashlib import sha256
from io import BytesIO
import json
import mimetypes
import os
from pathlib import Path
import sys
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import transfer9

NAME = 'Brisa'
EGG = '#56acb3'
BP = 'BP/entities/brisa.json'
RP = 'RP/entity/brisa.entity.json'
GEO = 'RP/models/entity/brisa.geo.json'
ANIM = 'RP/animations/brisa.animation.json'
MOTION = 'RP/animation_controllers/brisa.animation_controllers.json'
RENDER = 'RP/render_controllers/brisa.render_controllers.json'
STUDIO = '[data-entity-designer]'
WORKSHOP = '[data-script-workshop]'


def digest(data):
    return {'size': len(data), 'sha256': sha256(data).hexdigest()}


def unpack(data):
    with ZipFile(BytesIO(data)) as z:
        assert not z.testzip() and len(z.namelist()) == len(set(z.namelist()))
        return {key: z.read(key) for key in z.namelist() if not key.endswith('/')}


@contextmanager
def session(browser, source, pc, out, step, *, cancel_confirms=(), accept_confirms=()):
    """Serve real editor assets at the matching platform origin, without a server."""
    site = 'https://bridgepc.example/' if pc else transfer9.SITE
    archive = ZipFile(source) if source.is_file() else None
    prefix = 'BridgePC/assets/' if pc else 'assets/'

    def route(r):
        if not r.request.url.startswith(site):
            return r.abort()
        path = unquote(urlsplit(r.request.url).path).lstrip('/') or 'index.html'
        if '..' in path.split('/') or ':' in path or '\\' in path:
            return r.abort()
        try:
            raw = archive.read(prefix+path) if archive else (source/path).read_bytes()
        except (KeyError, FileNotFoundError, IsADirectoryError):
            return r.fulfill(status=404)
        mime = 'application/javascript' if path.endswith('.js') else mimetypes.guess_type(path)[0]
        return r.fulfill(body=raw, content_type=mime or 'application/octet-stream')

    errors, alerts = [], []
    p = browser.new_page(locale='en-US' if pc else 'es-ES', color_scheme='dark' if pc else 'light',
                         viewport={'width': 1366, 'height': 850} if pc else {'width': 390, 'height': 808},
                         is_mobile=not pc, has_touch=not pc, service_workers='block', accept_downloads=True)
    p.set_default_timeout(45000)
    # In a fresh profile the upstream default increment depends on native
    # directory access. Use the same local workspace on both platforms so
    # the export settings match. Native handles are tested separately.
    p.add_init_script('Object.defineProperty(window,"showDirectoryPicker",{value:undefined,configurable:true,writable:true})')
    p.on('pageerror', lambda e: errors.append(str(e)))
    expected = [(msg, False) for msg in cancel_confirms] + [(msg, True) for msg in accept_confirms]
    def dismiss(dialog):
        if expected and dialog.type == 'confirm' and dialog.message == expected[0][0]:
            if expected.pop(0)[1]:
                return dialog.accept()
        else:
            alerts.append(dialog.message)
        dialog.dismiss()
    p.on('dialog', dismiss)
    p.context.route('**/*', route)
    if not pc:
        p.add_init_script(transfer9.ANDROID)
    try:
        p.goto(site+'index.html', timeout=60000)
        p.wait_for_function('!!globalThis.SBEntities && !!globalThis.openWorkshop', timeout=60000)
        workshop(p, 'Proyectos')
        p.get_by_text('My projects · 0' if pc else 'Mis proyectos · 0', exact=True).wait_for()
        yield p
        assert not errors and not alerts and not expected, (errors, alerts, expected)
    except Exception:
        p.screenshot(path=out/(step+'-failure.png'))
        print(step, 'page errors', errors, 'alerts', alerts, flush=True)
        for dialog in p.locator('dialog[open]').all():
            print(dialog.inner_text(timeout=2000)[-800:], flush=True)
        raise
    finally:
        p.context.close()
        if archive:
            archive.close()


def workshop(page, tab):
    # The Android toolbar lives outside the WebView. Use its normal entry point.
    box = page.locator(WORKSHOP)
    if not box.locator('dialog[open]').count():
        page.evaluate('tab => window.openWorkshop(tab)', tab)
    else:
        box.locator('[data-tab="'+tab+'"]').click()
    box.locator('[data-tab="'+tab+'"][aria-current="page"]').wait_for()
    return box


def start(page, pc, backup):
    box = page.locator(WORKSHOP)
    if backup is None:
        transfer9.tap(box, 'Quick start' if pc else 'Inicio rápido')
        box.get_by_label('Project name' if pc else 'Nombre del proyecto', exact=True).fill(NAME)
        box.locator('main details summary').click()
        box.get_by_label('Allow events with Script API' if pc else 'Permitir eventos con Script API').uncheck()
        transfer9.tap(box, 'Create project' if pc else 'Crear proyecto')
    else:
        with page.expect_file_chooser() as picker:
            transfer9.tap(box, 'Open .brproject backup' if pc else 'Abrir copia .brproject')
        picker.value.set_files({'name': NAME+'.brproject', 'mimeType': 'application/octet-stream', 'buffer': backup})
    # Wait for the new project or the archive import to finish before opening the entity.
    box.locator('.option').filter(has_text='Entity Designer').click(timeout=60000)
    studio = page.locator(STUDIO)
    studio.locator('dialog[open]').wait_for()
    return studio


def field(studio, key):
    return studio.locator('[data-field="'+key+'"]')


def action(studio, key):
    studio.locator('[data-action="'+key+'"]').click()


def panel(studio, key):
    studio.locator('[data-panel="'+key+'"]').click()


def capture(page, out, name):
    page.screenshot(path=out/(name+'.png'), animations='disabled')


def save(page, studio, out, step):
    action(studio, 'review')
    studio.locator('[data-action="apply"]').wait_for()
    capture(page, out, step+'-review')
    paths = studio.locator('details.ed-review summary').all_inner_texts()
    assert any(path.endswith(BP) for path in paths), ('Missing behavior pack edit', paths)
    if step.endswith('-edit'):
        assert len(paths) == 2 and any('entity-designer/actor-' in path for path in paths), paths
    action(studio, 'apply')
    studio.locator('[data-action="done"]').wait_for()
    capture(page, out, step+'-saved')
    action(studio, 'done')
    studio.wait_for(state='detached')


def create(page, pc, out, step):
    studio = start(page, pc, None)
    studio.locator('[data-template="peaceful"]').click()
    field(studio, 'name').fill(NAME)
    field(studio, 'health').fill('20')
    field(studio, 'health').blur()
    capture(page, out, step+'-general')
    panel(studio, 'movement')
    field(studio, 'tempt').click()
    expect(field(studio, 'tempt')).to_be_checked()
    expect(field(studio, 'temptItem')).to_have_value('minecraft:apple')
    capture(page, out, step+'-apple')
    panel(studio, 'egg')
    field(studio, 'eggBase').fill(EGG)
    panel(studio, 'texture')
    action(studio, 'edit-texture')
    canvas = studio.locator('canvas.ed-canvas')
    canvas.wait_for()
    canvas.scroll_into_view_if_needed()
    # Draw a small accent on the head atlas with an ordinary pointer event.
    # A read-only comparison confirms that the edited PNG made it into the backup.
    rect = canvas.bounding_box()
    assert rect and rect['width'] > 64 and rect['height'] > 64
    before = canvas.evaluate('el=>el.toDataURL()')
    position = {'x': rect['width']*12.5/64, 'y': rect['height']*9.5/64}
    (canvas.click if pc else canvas.tap)(position=position)
    after = canvas.evaluate('el=>el.toDataURL()')
    assert before != after, 'The brush did not change a pixel'
    capture(page, out, step+'-paint')
    panel(studio, 'animation')
    for name in ('idle', 'walk'):
        expect(field(studio, name)).to_have_value('@'+name)
    capture(page, out, step+'-animation')
    save(page, studio, out, step)
    return b64decode(after.split(',')[1], validate=True)


def reopen(page, pc, backup, out, step, edit):
    studio = start(page, pc, backup)
    studio.locator('[data-actor$=":brisa"]').click()
    expect(field(studio, 'name')).to_have_value(NAME)
    expect(field(studio, 'health')).to_have_value('20')
    panel(studio, 'movement')
    expect(field(studio, 'tempt')).to_be_checked()
    expect(field(studio, 'temptItem')).to_have_value('minecraft:apple')
    panel(studio, 'egg')
    expect(field(studio, 'eggBase')).to_have_value(EGG)
    panel(studio, 'hitbox')
    width = field(studio, 'width')
    assert float(width.input_value()) == (0.6 if edit else 0.75)
    if edit:
        width.fill('0.75')
        width.blur()
    capture(page, out, step+'-hitbox')
    if edit:
        save(page, studio, out, step)
    else:
        page.keyboard.press('Escape')
        studio.wait_for(state='detached')


def check_project(page, out, step):
    box = workshop(page, 'Revisar')
    box.locator('[data-quality="0"]').click()
    checks = page.locator('[data-quality-panel]')
    checks.locator('section.results').wait_for(timeout=60000)
    capture(page, out, step+'-checks')
    assert not checks.locator('article.error').count(), checks.locator('section.results').inner_text()
    status = checks.locator('[role=status]').inner_text()
    checks.locator('button.close').click()
    checks.wait_for(state='detached')
    return status


def export(page, pc, ext):
    box = page.locator(WORKSHOP)
    if ext == '.brproject':
        label = 'Save .brproject backup' if pc else 'Guardar copia .brproject'
    else:
        label = 'Export .mcaddon' if pc else 'Exportar .mcaddon'
    if not pc:
        return transfer9.export(page, label, ext)['buffer']
    # Chromium receives desktop downloads. Refuse to bypass failed preflight checks.
    received = []
    def handle_download(download):
        received.append(download)
    page.on('download', handle_download)
    try:
        transfer9.tap(box, label)
        review = page.locator('[data-block-review] dialog[open]')
        for _ in range(450):
            if received:
                break
            if ext == '.mcaddon' and review.count():
                assert not review.locator('.warning').count(), review.inner_text()
                review.locator('button').last.click()
            page.wait_for_timeout(100)
        assert len(received) == 1, (ext, box.locator('footer').inner_text())
        result = received[0]
        assert result.suggested_filename.endswith(ext) and result.failure() is None
        return result.path().read_bytes()
    finally:
        page.remove_listener('download', handle_download)


def inspect(backup, addon, width, pixels):
    raw, files = unpack(backup), unpack(addon)
    assert 'config.json' in raw
    assert all(k.startswith((NAME+' BP/', NAME+' RP/')) for k in files), sorted(files)
    compiled = {k[len(NAME)+1:]: data for k, data in files.items()}
    assert all('entity-designer/' not in path and 'builds/' not in path for path in compiled)
    png = 'RP/'+json.loads(raw[RP])['minecraft:client_entity']['description']['textures']['default']+'.png'
    assert png.startswith('RP/textures/entity/brisa') and '..' not in png
    expected = {BP, RP, png, GEO, ANIM, MOTION, RENDER, 'RP/texts/en_US.lang'}
    assert expected <= raw.keys() and expected <= compiled.keys(), (sorted(raw), sorted(compiled))
    sidecar, = [key for key in raw if key.startswith('entity-designer/actor-')]
    record = json.loads(raw[sidecar])
    assert record['hash'] == sha256(raw[BP]).hexdigest() and record['template'] == 'peaceful'
    assert raw[png] == compiled[png] == pixels
    for key in (BP, RP, GEO, ANIM, MOTION, RENDER):
        # Dash removes spaces around && and lowercases the three MoLang
        # aliases. Keep every other value and every JSON key exact.
        source = raw[key]
        if key == MOTION:
            source = source.replace(b' && ', b'&&')
        if key == RENDER:
            for alias in (b'Geometry.default', b'Material.default', b'Texture.default'):
                source = source.replace(alias, alias.lower())
        assert json.loads(source) == json.loads(compiled[key]), key
    server = json.loads(compiled[BP])['minecraft:entity']
    client = json.loads(compiled[RP])['minecraft:client_entity']['description']
    ident = server['description']['identifier']
    assert ident.endswith(':brisa') and client['identifier'] == ident == record['id']
    assert server['description']['is_spawnable'] and server['description']['is_summonable']
    c = server['components']
    assert c['minecraft:health'] == {'value': 20, 'max': 20}
    assert c['minecraft:behavior.tempt']['items'] == ['minecraft:apple']
    assert c['minecraft:collision_box']['width'] == width, (c['minecraft:collision_box'], width)
    assert 'minecraft:behavior.random_stroll' in c and 'minecraft:attack' not in c
    assert client['spawn_egg']['base_color'].lower() == EGG
    assert client['textures']['default']+'.png' == png[3:]
    assert client['geometry']['default'] == json.loads(compiled[GEO])['minecraft:geometry'][0]['description']['identifier']
    assert client['render_controllers'][0] in json.loads(compiled[RENDER])['render_controllers']
    states = json.loads(compiled[MOTION])['animation_controllers'][client['animations']['bridge_motion']]['states']
    clips = json.loads(compiled[ANIM])['animations']
    for name in ('idle', 'walk'):
        assert states[name]['animations'] == [name] and client['animations'][name] in clips
    lang = compiled['RP/texts/en_US.lang'].decode('utf-8')
    assert 'entity.'+ident+'.name=Brisa' in lang and 'item.spawn_egg.entity.'+ident+'.name=' in lang
    for pack in ('BP', 'RP'):
        key = pack+'/manifest.json'
        source = json.loads(raw[key])['header']
        output = json.loads(compiled[key])
        assert source['uuid'] == output['header']['uuid']
        assert source['version'] == [1, 0, 0] and output['header']['version'] == [1, 0, 1]
        assert all(module['version'] == [1, 0, 1] for module in output['modules'])
        if pack == 'BP':
            link, = output['dependencies']
            assert link['uuid'] == json.loads(compiled['RP/manifest.json'])['header']['uuid']
            assert link['version'] == [1, 0, 1]
    return raw, compiled, sidecar


def run(browser, sources, out, reverse):
    profile = 'windows' if reverse else 'android'
    results = []
    backup = previous = None
    for index, pc in enumerate((reverse, not reverse, reverse)):
        step = profile+'-'+('create', 'edit', 'return')[index]
        print(step, flush=True)
        with session(browser, sources[pc], pc, out, step) as page:
            if index == 0:
                pixels = create(page, pc, out, step)
            else:
                reopen(page, pc, backup, out, step, edit=index==1)
            checks = check_project(page, out, step)
            workshop(page, 'Proyectos')
            backup = export(page, pc, '.brproject')
            addon = export(page, pc, '.mcaddon')
            raw, compiled, sidecar = inspect(backup, addon, 0.75 if index else 0.6, pixels)
            if previous:
                assert set(raw) == set(previous), sorted(set(raw)^set(previous))
                changed = {k for k in raw if raw[k] != previous[k]}
                assert changed == ({BP, sidecar} if index==1 else set()), changed
                if index==1:
                    expected = json.loads(previous[BP])
                    expected['minecraft:entity']['components']['minecraft:collision_box']['width'] = 0.75
                    assert expected == json.loads(raw[BP])
                else:
                    assert compiled == last_compiled, sorted(k for k in compiled.keys() | last_compiled.keys()
                                                             if compiled.get(k) != last_compiled.get(k))
            previous, last_compiled = raw, compiled
            results.append({'step': step, 'brproject': digest(backup), 'mcaddon': digest(addon),
                            'source': len(raw), 'compiled': len(compiled), 'png': digest(pixels), 'checks': checks})
            if index == 2:
                (out/(profile+'-Brisa.brproject')).write_bytes(backup)
                (out/(profile+'-Brisa.mcaddon')).write_bytes(addon)
    return results


def main():
    if not __debug__:
        raise SystemExit('Leave Python assertions enabled.')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('android', type=Path, nargs='?', default=ROOT/'app/assets')
    parser.add_argument('desktop', type=Path, nargs='?', default=ROOT/'app/assets')
    parser.add_argument('--out', type=Path, default=ROOT/'build/qa18/brisa')
    args = parser.parse_args()
    sources = [path.resolve(strict=True) for path in (args.android, args.desktop)]
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROME'))
        try:
            report = {'browser': browser.version, 'deviceVerified': False, 'runtimeVerified': False,
                      'inputs': [{'name': p.name, **digest(p.read_bytes())} if p.is_file() else 'prepared assets' for p in sources],
                      'trips': [run(browser, sources, args.out, pc) for pc in (False, True)]}
        finally:
            browser.close()
    (args.out/'exchange.json').write_text(json.dumps(report, indent=2)+'\n', encoding='utf8')
    print('Both Brisa round trips passed.', args.out)


if __name__ == '__main__':
    main()
