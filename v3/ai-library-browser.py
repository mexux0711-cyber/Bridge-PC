"""Offline Library transfer of a saved scripted Vigía in fresh browser profiles.

Supply the actual .brproject from the visual walkthrough. The host's pack
picker/download boundary is simulated. No Minecraft instance is involved.
"""
from pathlib import Path
import argparse
import base64
import json
import os
import runpy
from playwright.sync_api import expect, sync_playwright

journey = runpy.run_path('v3/library-browser.py')
api = journey['api']
workshop, library, action = api['workshop'], journey['library'], api['action']
unpack, export = api['unpack'], api['export']


def meta(files):
    actors = [json.loads(v) for k, v in files.items() if k.startswith('entity-designer/actor2-')]
    assert len(actors) == 1
    record = actors[0]
    assert record['format'] == 'superior-entity/2'
    assert record['ai']['preset'] == 'guardian' and record['ai']['mode'] == 'script'
    return record


def check_assets(files, identifier):
    # The compiler may vary the directory prefix and the names of shared
    # resources. Resolve the references in the actual exported client entity.
    docs = [json.loads(v) for k, v in files.items()
            if ' RP/' in k or k.startswith('RP/') if k.endswith('.json') and 'RP/texts/' not in k]
    client, = [doc['minecraft:client_entity']['description'] for doc in docs
               if doc.get('minecraft:client_entity', {}).get('description', {}).get('identifier') == identifier]
    assert any(k.endswith('RP/' + client['textures']['default'] + '.png') for k in files)
    assert any(geo['description']['identifier'] == client['geometry']['default']
               for doc in docs for geo in doc.get('minecraft:geometry', []))
    for group in ['animations', 'animation_controllers', 'render_controllers']:
        refs = client['animations'].values() if group != 'render_controllers' else client[group]
        prefix = {'animations': 'animation.', 'animation_controllers': 'controller.animation.',
                  'render_controllers': 'controller.render.'}[group]
        selected = [key for key in refs if key.startswith(prefix)]
        assert selected and all(any(key in doc.get(group, {}) for doc in docs) for key in selected)
    assert any(identifier.encode() in v for k, v in files.items() if k.endswith('RP/texts/en_US.lang'))


def download(page, desktop, lib, name):
    if desktop:
        with page.expect_download() as receive:
            action(lib, name)
        return receive.value.path().read_bytes()
    page.evaluate("""() => {
        delete window.aiDownload;
        window.AndroidSaveDownload = async b => {
            window.aiDownload = Array.from(new Uint8Array(await b.arrayBuffer()));
            return true;
        };
    }""")
    action(lib, name)
    page.wait_for_function('!!window.aiDownload')
    data = bytes(page.evaluate('window.aiDownload'))
    page.evaluate('delete window.AndroidSaveDownload')
    return data


def commit(studio):
    action(studio, 'review')
    studio.locator('[data-action=apply]').wait_for()
    consent = studio.locator('[data-action=script-consent]')
    if consent.count():
        consent.check()
    action(studio, 'apply')
    studio.locator('[data-action=done]').wait_for()
    action(studio, 'done')
    studio.wait_for(state='detached')


def open_actor(page, slug):
    box = workshop(page, 'Crear')
    box.locator('.option').filter(has_text='Entity Designer').click()
    studio = page.locator(api['STUDIO'])
    studio.locator('[data-actor="' + slug + '"]').click()
    api['panel'](studio, 'measure')
    expect(studio.locator('[data-measure=size]')).to_contain_text(' × 15 × ')
    api['panel'](studio, 'ai')
    studio.locator('[data-ai-view=guided]').click()
    return studio


def save(page, desktop, project):
    # The same height tool used by Brisa must preserve the original graph.
    initial = meta(unpack(project))
    studio = api['start'](page, desktop, project)
    studio.locator('[data-actor="vigia:vigia"]').click()
    api['panel'](studio, 'measure')
    api['field'](studio, 'targetHeight').fill('15')
    action(studio, 'apply-height')
    expect(studio.locator('[data-measure=size]')).to_contain_text(' × 15 × ')
    commit(studio)
    studio = open_actor(page, 'vigia:vigia')
    expect(studio.locator('[data-ai-field=grace]')).to_have_value('3')
    page.keyboard.press('Escape')
    studio.wait_for(state='detached')
    workshop(page, 'Proyectos')
    files = unpack(export(page, desktop, '.brproject'))
    actor = meta(files)
    assert actor['ai'] == initial['ai']
    print('Height changed to 15, original graph and timing preserved', flush=True)
    lib = library(page)
    lib.locator(f'[data-path="{actor["path"]}"]').click()
    for key, value in [('author', 'IMe'), ('credits', 'IMe and Hirxs'), ('license', 'GPL-3.0')]:
        inp = lib.locator(f'[name={key}]')
        if inp.is_editable():
            inp.fill(value)
    action(lib, 'save')
    lib.locator('.entry').first.click()
    action(lib, 'share')
    lib.locator('main input[type=checkbox]').check()
    portable = download(page, desktop, lib, 'download')
    resource = json.loads(portable)
    m = resource['manifest']
    assert m['origin'] == '' and m['author'] and m['license'] and 'scripts' in m['requirements']
    assert not any(f['path'].endswith(('manifest.json', '.js')) for f in resource['files'])
    data = {f['path']: base64.b64decode(f['data']) for f in resource['files']}
    assert meta(data) == actor
    action(lib, 'back')
    action(lib, 'back')
    lib.locator('.entry').first.click()
    action(lib, 'use')
    action(lib, 'plan')
    expect(lib.locator('main h3')).to_have_text('vigia:vigia_2')
    lib.locator('main input[type=checkbox]').check()
    action(lib, 'apply')
    action(lib, 'done')
    studio = open_actor(page, 'vigia:vigia_2')
    grace = studio.locator('[data-ai-field=grace]')
    expect(grace).to_have_value('3')
    grace.fill('9')
    grace.blur()
    commit(studio)
    workshop(page, 'Proyectos')
    pair = unpack(export(page, desktop, '.brproject'))
    assert pair[actor['path']] == files[actor['path']]
    assert json.loads(pair['entity-designer/actor2-5-vigia_vigia.json']) == actor
    other = json.loads(pair['entity-designer/actor2-5-vigia_vigia_2.json'])
    assert other['ai']['layout'] == actor['ai']['layout']
    assert other['ai']['settings'] == {**actor['ai']['settings'], 'grace': 9}
    lib = library(page)
    lib.locator(f'[data-path="{other["path"]}"]').click()
    action(lib, 'save')
    expect(lib.locator('.entry')).to_have_count(2)
    backup = download(page, desktop, lib, 'backup')
    assert backup.startswith(b'superior-library-backup/1\n')
    lib.locator('#close').click()
    workshop(page, 'Proyectos')
    final = unpack(export(page, desktop, '.brproject'))
    for path, contents in pair.items():
        if path.startswith(('BP/', 'RP/', 'entity-designer/')):
            assert final[path] == contents, path
    print('Saved and independently modified the second actor', flush=True)
    return backup, portable, actor, other, m


def import_into(page, desktop, backup, portable, actor, other, m, out, label):
    dialog = page.locator(api['WORKSHOP'])
    tap = api['transfer9'].tap
    tap(dialog, 'Quick start' if desktop else 'Inicio rápido')
    dialog.get_by_label('Project name' if desktop else 'Nombre del proyecto', exact=True).fill('Shore')
    dialog.locator('main details summary').click()
    dialog.get_by_label('Allow events with Script API' if desktop else 'Permitir eventos con Script API').uncheck()
    tap(dialog, 'Create project' if desktop else 'Crear proyecto')
    dialog.locator('.option').first.wait_for()
    lib = library(page)
    action(lib, 'local')
    file = lib.locator('input[type=file]')
    # A shared resource and an independent library backup must both decode.
    file.set_input_files({'name': 'vigia.brresource.json', 'buffer': portable, 'mimeType': 'application/json'})
    expect(lib.locator('[data-action=use]')).to_be_visible()
    action(lib, 'back')
    file.set_input_files({'name': 'AI.brlibrary', 'buffer': backup, 'mimeType': 'application/octet-stream'})
    action(lib, 'restore')
    for copy, source in enumerate((actor, other)):
        lib.locator(f'.entry[data-path="{source["id"]}"]').click()
        action(lib, 'use')
        expect(lib.locator('[name=namespace]')).to_have_value('shore')
        action(lib, 'plan')
        expect(lib.locator('main h3')).to_have_text('shore:vigia' + ('_2' if copy else ''))
        expect(lib.locator('[data-action=apply]')).to_be_disabled()
        if not copy:
            # Declining the first proposal must leave both the project and the library intact.
            action(lib, 'back')
            action(lib, 'plan')
            expect(lib.locator('main h3')).to_have_text('shore:vigia')
            expect(lib.locator('main')).to_contain_text('manifest.json')
            api['capture'](page, out, label + '-permission')
        lib.locator('main input[type=checkbox]').check()
        action(lib, 'apply')
        lib.locator('[data-action=done]').wait_for()
        action(lib, 'back')
    expect(lib.locator('.entry')).to_have_count(2)
    lib.locator('#close').click()
    workshop(page, 'Proyectos')
    pair = unpack(export(page, desktop, '.brproject'))
    game = unpack(export(page, desktop, '.mcaddon'))
    credits = [json.loads(v) for k, v in pair.items() if k.startswith('library-resources/credit-')]
    assert {row['identifier'] for row in credits} == {'shore:vigia', 'shore:vigia_2'}
    for row in credits:
        assert all(row[k] == m[k] for k in ('author', 'license', 'credits', 'version'))
    for suffix, source in [('', actor), ('_2', other)]:
        key = '5-shore_vigia' + suffix
        record = json.loads(pair['entity-designer/actor2-' + key + '.json'])
        assert record['ai'] == source['ai'] and record['id'] == 'shore:vigia' + suffix
        path = 'BP/scripts/superior_ai/' + key + '.js'
        assert any(k.endswith(path) and v == pair[path] for k, v in game.items())
        assert record['id'].encode() in pair[path]
        for files in (pair, game):
            check_assets(files, record['id'])
    print('Both transferred actors and game scripts verified', flush=True)
    lib = library(page)
    action(lib, 'undo')
    action(lib, 'confirm-undo')
    lib.locator('.entry').first.wait_for()
    lib.locator('#close').click()
    studio = open_actor(page, 'shore:vigia')
    expect(studio.locator('[data-ai-field=grace]')).to_have_value('3')
    page.keyboard.press('Escape')
    studio.wait_for(state='detached')
    workshop(page, 'Proyectos')
    project = export(page, desktop, '.brproject')
    packed = export(page, desktop, '.mcaddon')
    raw, compiled = unpack(project), unpack(packed)
    rec = meta(raw)
    assert rec['id'] == 'shore:vigia' and rec['ai']['layout'] == actor['ai']['layout']
    assert rec['ai']['settings'] == actor['ai']['settings']
    credits = [json.loads(v) for k, v in raw.items() if k.startswith('library-resources/credit-')]
    assert len(credits) == 1
    for key in ('author', 'license', 'credits'):
        assert credits[0][key] == m[key], key
    assert not any('entity-designer/' in k or 'library-resources/' in k for k in compiled)
    for files in (raw, compiled):
        assert not any('vigia_2' in k for k in files)
        paths = [k for k in files if k.endswith('scripts/superior_ai/5-shore_vigia.js')]
        assert len(paths) == 1, list(files)
        assert b'shore:vigia' in files[paths[0]]
        entry = next(v for k, v in files.items() if k.endswith('BP/scripts/main.js'))
        assert entry.count(b'5-shore_vigia.js') == 1 and b'vigia_2' not in entry
        bp = next(json.loads(v) for k, v in files.items() if k.endswith('BP/manifest.json'))
        assert sum(x.get('type') == 'script' for x in bp['modules']) == 1
        assert sum(x.get('module_name') == '@minecraft/server' for x in bp['dependencies']) == 1
    (out/(label+'.brproject')).write_bytes(project)
    (out/(label+'.mcaddon')).write_bytes(packed)
    print(label, 'independent copy, script approval and duplicate undo OK', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('apk', type=Path)
    parser.add_argument('zip', type=Path)
    parser.add_argument('--project', type=Path, required=True)
    parser.add_argument('--out', type=Path, default=Path('build/qa19/ai-library'))
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.environ['CHROME'])
        for start in (True, False):
            assets = (args.apk, args.zip)
            label = 'pc-to-android' if start else 'android-to-pc'
            print(label, flush=True)
            with api['session'](browser, assets[start], start, args.out, label+'-source') as page:
                payload = save(page, start, args.project.read_bytes())
            with api['session'](browser, assets[not start], not start, args.out, label+'-target') as page:
                import_into(page, not start, *payload, args.out, label)
        browser.close()
