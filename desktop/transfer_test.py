"""Round-trip a real project and a separate personal template in four profiles.

Usage: python desktop/transfer_test.py [BridgeMobile-beta10.apk] [BridgePC/assets]
Set CHROME to a Chromium executable. No sockets, personal files or native picker
required. AndroidExport is simulated. Windows exports use browser downloads.
"""
from contextlib import contextmanager
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import sys
from tempfile import TemporaryDirectory
from urllib.parse import urlparse, unquote
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import transfer9 as mobile

WINDOWS = 'https://bridgepc.example/'
APK = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else ROOT.parent/'Bridge-Movile/BridgeMobile-beta10.apk'
PC = Path(sys.argv[2]).resolve() if len(sys.argv) > 2 else ROOT/'build/desktop/BridgePC/assets'


@contextmanager
def desktop(pw):
    def serve(route):
        url = route.request.url
        if not url.startswith(WINDOWS):
            return route.abort()
        path = (PC / (unquote(urlparse(url).path).lstrip('/') or 'index.html')).resolve()
        if not path.is_relative_to(PC) or not path.is_file():
            return route.fulfill(status=404)
        return route.fulfill(path=path)

    errors = []
    browser = pw.chromium.launch(executable_path=str(mobile.CHROME))
    page = browser.new_page(viewport={'width':1366, 'height':850}, locale='es-ES',
                            service_workers='block', accept_downloads=True)
    page.set_default_timeout(18000)
    page.set_default_navigation_timeout(60000)
    page.route('**/*', serve)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept() if d.type == 'beforeunload' else d.dismiss())
    try:
        page.goto(WINDOWS)
        page.locator('#pc-toolbar [data-action=more]').wait_for()
        assert page.evaluate("""async()=>{
          const app=await (await import('/assets/main-eeb31a7b.js')).A.getApp();
          await app.projectManager.projectReady.fired;
          return app.projects.length;
        }""") == 0
        assert page.evaluate('!!window.BridgePC && !window.AndroidExport')
        assert not page.evaluate(mobile.TEMPLATES)
        yield page
        assert not errors, errors
    except Exception:
        print('Desktop errors:', errors[:5])
        if page.locator('dialog[open]').count():
            print(page.locator('dialog[open]').first.inner_text()[-900:])
        raise
    finally:
        browser.close()


def tap(page, name):
    page.locator('dialog[open]').get_by_role('button', name=name, exact=True).click()


def edit_settings(page, first):
    tap(page, 'Crear')
    page.get_by_text('Mis creaciones', exact=True).wait_for()
    tap(page, 'Configuración del addon')
    if not first:
        page.get_by_text('Activar habilidades', exact=True).first.wait_for()
    tap(page, 'Añadir control')
    tap(page, 'Interruptor' if first else 'Deslizador')
    page.get_by_label('Nombre visible', exact=True).fill('Activar habilidades' if first else 'Intensidad')
    tap(page, 'Aplicar al borrador')
    tap(page, 'Revisar migración' if first else 'Revisar cambios')
    if first:
        tap(page, 'Ver cambios')
    tap(page, 'Migrar y guardar' if first else 'Guardar cambios')
    page.get_by_text('Cambios guardados', exact=True).wait_for()


def audit_backup(page, backup, original, count):
    with ZipFile(BytesIO(backup['buffer'])) as z:
        assert z.testzip() is None
        assert all(not n.startswith('/') and '\\' not in n and ':' not in n
                   and '..' not in n.split('/') for n in z.namelist())
        assert len({n.casefold() for n in z.namelist()}) == len(z.namelist())
        for path, text in (SCRIPTS if count == 2 else SCRIPTS[:1]):
            assert z.read(path) == text.encode('utf-8'), path
        manifest = json.loads(z.read('BP/manifest.json'))
        assert manifest['format_version'] == 3
        assert [s['text'] for s in manifest['settings']] == ['Activar habilidades','Intensidad'][:count]
        recovery = json.loads(z.read('bridge-mobile-BP-v2-backup.json'))
        v2 = next(r['before'] for r in recovery['restore'] if r['file'] == 'manifest.json')
        assert sha256(v2.encode()).hexdigest() == original['files']['BP/manifest.json']
        files = {k:sha256(z.read(k)).hexdigest() for k in z.namelist()
                 if k.startswith(('BP/', 'RP/')) and not k.endswith('/')}
        assert original['files'].keys() <= files.keys()
        assert original['cards'] == json.loads(z.read('bridge-mobile-cards.json'))['rows']
        current = page.evaluate(mobile.STATE, list(files))
        assert current['files'] == files and current['cards'] == original['cards']
        print(f"Verified {len(files)} pack files, 4 cards, V2 backup and {count} V3 setting(s).", flush=True)
        return current


SCRIPTS = [
    ('BP/scripts/transfer/greeting.js', 'export const greeting = "Olá, ¡mundo! 🌉";\r\n'),
    ('BP/scripts/transfer/show.ts',
     'import { greeting } from "./greeting.js";\r\nexport const label: string = greeting;\r\n'),
]


def add_script(page, index):
    assert page.evaluate("""async ([path,text])=>{
      const pr=(await import('/assets/main-eeb31a7b.js')).A.instance.project;
      const snapshot=await ScriptFiles.snapshot(pr);
      if(snapshot.files.has(path))throw Error('Unexpected transfer fixture collision');
      return ScriptJournal.commit(pr,snapshot,[{path,text}]);
    }""", SCRIPTS[index])


def restore(page, backup, template, expected, pc):
    if pc:
        page.locator('#pc-toolbar [data-action=more]').click()
        with page.expect_file_chooser() as fc:
            page.locator('#pc-files-menu [data-action=open]').click()
        fc.value.set_files(backup)
    else:
        mobile.choose(page, 'Abrir copia .brproject', backup)
    page.get_by_text('Mis creaciones', exact=True).wait_for(timeout=30000)
    mobile.confirm(page, expected)
    assert not page.evaluate(mobile.TEMPLATES), 'Personal templates must stay separate'
    tap(page, 'Plantillas')
    tap(page, 'Mis plantillas')
    mobile.choose(page, 'Importar plantilla', template)
    tap(page, 'Guardar en Mis plantillas')
    page.locator('.tpl-row').filter(has_text='Poder portátil').first.wait_for()
    assert page.evaluate(mobile.TEMPLATES) == [json.loads(template['buffer'])]
    page.reload()
    page.wait_for_function("typeof window.openWorkshop === 'function'")
    if pc:
        page.locator('#pc-toolbar [data-action=create]').click()
    else:
        page.evaluate("openWorkshop('Crear')")
    page.get_by_text('Mis creaciones', exact=True).wait_for()
    mobile.confirm(page, expected)
    assert page.evaluate(mobile.TEMPLATES) == [json.loads(template['buffer'])]
    print('Fresh import and reload verified on', 'PC' if pc else 'Android', flush=True)


def download(page, locator, extension):
    with page.expect_download() as saved:
        locator.click()
    file = saved.value
    assert file.suggested_filename.endswith(extension)
    return dict(name=file.suggested_filename, buffer=file.path().read_bytes(),
                mimeType='application/json' if extension.endswith('json') else 'application/octet-stream')


def transfer(pw, temp):
    with mobile.launch(pw, temp/'from-android', APK) as source:
        _, template, original = mobile.prepare(source)
        add_script(source, 0)
        edit_settings(source, True)
        tap(source, 'Proyectos')
        backup = mobile.export(source, 'Guardar copia .brproject', '.brproject')
        sent = audit_backup(source, backup, original, 1)
    with desktop(pw) as pc:
        restore(pc, backup, template, sent, pc=True)
        add_script(pc, 1)
        edit_settings(pc, False)
        tap(pc, 'Crear')
        tap(pc, 'Plantillas')
        tap(pc, 'Mis plantillas')
        pc.locator('.tpl-row').filter(has_text='Poder portátil').first.click()
        tap(pc, 'Compartir plantilla')
        tap(pc, 'Revisar contenido')
        shared = download(pc, pc.get_by_role('button', name='Exportar archivo', exact=True), '.brtemplate.json')
        assert json.loads(shared['buffer']) == json.loads(template['buffer'])
        tap(pc, 'Cerrar')
        pc.locator('#pc-toolbar [data-action=more]').click()
        returned = download(pc, pc.locator('#pc-files-menu [data-action=save]'), '.brproject')
        edited = audit_backup(pc, returned, original, 2)
    with mobile.launch(pw, temp/'to-android', APK) as dest:
        restore(dest, returned, shared, edited, pc=False)
        tap(dest, 'Proyectos')
        final = mobile.export(dest, 'Guardar copia .brproject', '.brproject')
        assert audit_backup(dest, final, original, 2) == edited
        tap(dest, 'Crear')
        dest.get_by_text('Mis creaciones', exact=True).wait_for()
        tap(dest, 'Configuración del addon')
        dest.get_by_text('Intensidad', exact=True).first.wait_for()
        dest.get_by_text('Importar y restaurar', exact=True).click()
        # The second save on PC changed the migrated file. The V2 recovery
        # guard must refuse to overwrite this edit on the receiving device.
        tap(dest, 'Revertir migración')
        dest.get_by_text('El archivo cambió después de migrar.', exact=False).first.wait_for()
        tap(dest, 'Crear')
        dest.get_by_text('Mis creaciones', exact=True).wait_for()
        mobile.confirm(dest, edited)
        dest.locator('.rowTitle').filter(has_text='Habilidad con recarga').first.click()
        tap(dest, 'Nodos')
        expect(dest.locator('.fc-node')).to_have_count(5)
        print('Android → PC → Android passed, including personal template, V2 recovery guard and editable graph.')
    with desktop(pw) as final_pc:
        restore(final_pc, final, shared, edited, pc=True)
        final_pc.locator('.rowTitle').filter(has_text='Habilidad con recarga').first.click()
        tap(final_pc, 'Nodos')
        expect(final_pc.locator('.fc-node')).to_have_count(5)
        print('PC → Android → PC passed, including UTF-8/CRLF JS and TS, relative import and editable graph.')


if __name__ == '__main__':
    if not __debug__ or not APK.is_file() or not (PC/'desktop.js').is_file():
        sys.exit('Run with assertions enabled, a built Android APK and built Windows assets.')
    with TemporaryDirectory(prefix='bridge-return-') as tmp, sync_playwright() as pw:
        transfer(pw, Path(tmp))
