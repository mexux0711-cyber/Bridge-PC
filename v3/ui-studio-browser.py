"""Exercise the integrated UI Designer on the full offline editor or packaged assets."""
import os
import argparse
from pathlib import Path
from threading import Thread
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


class Local(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def copyfile(self, *args):
        try:
            super().copyfile(*args)
        except (ConnectionResetError, BrokenPipeError):
            pass


class Server(ThreadingHTTPServer):
    request_queue_size = 64


def exercise(browser, base, profile, dest):
    mobile = profile != 'pc'
    page = browser.new_page(viewport=dict(width=390, height=844) if mobile else dict(width=1440, height=900),
                            is_mobile=mobile, has_touch=mobile, locale='es-ES', color_scheme='dark')
    page.set_default_timeout(5000)
    page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    page.on('dialog', lambda d: d.accept())
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.add_init_script('window.AndroidExport={theme(){}}')
    ui = page.locator('dialog.studio')
    status = ui.locator('.status')

    def capture(name):
        page.wait_for_timeout(300)
        if dest:
            dest.mkdir(exist_ok=True, parents=True)
            page.screenshot(path=dest / (profile + '-' + name + '.png'))

    def click(key, scope=None):
        box = scope if scope is not None else ui
        box.locator(f'button[data-action="{key}"]:visible').first.click()

    def check_save(path):
        click('Save')
        pane = ui.locator('.popup .pane')
        pane.wait_for()
        assert path in pane.inner_text(), pane.inner_text()
        click('Back up and save', pane)
        pane.wait_for(state='hidden')
        page.wait_for_function("p=>document.querySelector('[data-ui-designer]').shadowRoot.querySelector('.status').textContent.includes(p)", arg=path)
        click('Interfaces')
        assert path in ui.locator('.intro').inner_text()

    def card(index):
        ui.locator('.cards .sample').nth(index).click()
        ui.locator('.sbc-stage').wait_for()
        page.wait_for_timeout(250)
        assert not ui.locator('.status.danger').count(), status.inner_text()

    try:
        page.goto(base, timeout=60000, wait_until='domcontentloaded')
        page.get_by_text('Nuevo proyecto', exact=True).first.wait_for(timeout=30000)
        page.evaluate("window.openWorkshop('Crear')")
        main = page.locator('dialog main')
        main.get_by_role('button', name='UI Designer').click()
        main.get_by_label('Nombre del proyecto', exact=True).fill('Sapphire')
        main.get_by_role('button', name='Crear proyecto').click()
        ui.locator('.intro').wait_for(timeout=20000)
        capture('start')
        card(0)
        capture('hud')
        if mobile:
            click('Inspector', ui.locator('.foot'))
        props = ui.locator('.inspector')
        label = props.locator('[data-prop=text]').first
        label.fill('Sapphire')
        label.press('Tab')
        assert label.input_value() == 'Sapphire'
        click('Undo')
        assert label.input_value() != 'Sapphire'
        click('Redo')
        assert label.input_value() == 'Sapphire'
        click('bottom_right', props)
        capture('anchors')
        click('Split')
        source = ui.locator('.source textarea')
        assert 'Sapphire' in source.input_value()
        capture('split')
        old_code = source.input_value()
        source.fill('{')
        page.wait_for_timeout(650)
        assert ui.locator('.status.danger').count()
        click('Revert')
        assert source.input_value() == old_code
        click('Design')
        click('Timeline')
        click('Play', ui.locator('.console'))
        click('Pause')
        click('Timeline')
        check_save('RP/ui/hud.json')
        ui.locator('.intro button.line').filter(has_text='hud.json').first.click()
        assert label.input_value() == 'Sapphire'
        click('Interfaces')
        card(2)
        click('Nodes')
        assert ui.locator('.ui-action-graph').count()
        capture('nodes')
        click('Nodes')
        click('Preview', ui.locator('.top'))
        ui.locator('.surface .sbc-button').first.click()
        assert '15' in ui.locator('.surface').inner_text()
        capture('shop')
        click('Stop', ui.locator('.top'))
        check_save('BP/scripts/shop.js')
        card(1)
        click('Preview', ui.locator('.top'))
        checkbox = ui.locator('.surface input[type=checkbox]').first
        assert checkbox.is_checked()
        checkbox.click()
        assert not checkbox.is_checked()
        capture('settings')
        click('Stop', ui.locator('.top'))
        check_save('BP/scripts/settings.js')
        # External JSONC becomes a copy. Source edits, comments and the draft must survive.
        with page.expect_file_chooser() as choose:
            click('Import interface')
        raw = b'// keep this comment\r\n{"namespace":"local","note":{"type":"label","text":"Review","size":[50,12]}}\r\n'
        choose.value.set_files(dict(name='inspect.json', mimeType='application/json', buffer=raw))
        ui.locator('.sbc-stage').wait_for()
        if mobile:
            click('Inspector', ui.locator('.foot'))
        label.fill('Reviewed')
        label.press('Tab')
        click('Code', ui.locator('.toolbar'))
        assert source.input_value().startswith('// keep this comment') and 'Reviewed' in source.input_value()
        click('Interfaces')
        click('Resume draft')
        assert label.input_value() == 'Reviewed'
        check_save('RP/ui/inspect.json')
        card(0)
        if mobile:
            click('Library', ui.locator('.foot'))
        click('Progress bar', ui.locator('.library'))
        click('Code', ui.locator('.toolbar'))
        assert 'meter_2' in source.input_value()
        assert not errors, errors
        print('Passed offline studio', profile, browser.version)
    except Exception:
        print('Errors', errors, 'Status', status.all_inner_texts())
        print(page.locator('dialog').all_inner_texts().__str__()[-1100:])
        capture('failure')
        raise
    finally:
        page.context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--assets', type=Path, default=root / 'app/assets')
    parser.add_argument('--capture', type=Path)
    parser.add_argument('--profile', choices=['mobile', 'pc', 'both'], default='both')
    args = parser.parse_args()
    with Server(('127.0.0.1', 0), partial(Local, directory=args.assets)) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROME'))
        try:
            for profile in (['pc', 'mobile'] if args.profile == 'both' else [args.profile]):
                exercise(browser, f'http://127.0.0.1:{server.server_port}/', profile, args.capture)
        finally:
            browser.close()
            server.shutdown()
