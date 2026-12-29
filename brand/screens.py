"""Capture the shipped Superior Bridge web UI with Edge and Playwright.

    python -X utf8 brand/screens.py [app/assets | package.apk]

Set CHROME for a non-standard installation. A loopback server serves the
unmodified assets. The Android window, toolbar and system dialogs are absent.
Each viewport starts with a new browser context and no projects or preferences.
"""
import argparse
from contextlib import nullcontext
from hashlib import sha256
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path, PurePosixPath
from threading import Event, Thread
from urllib.parse import unquote, urlsplit
from zipfile import ZipFile

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / 'build' / 'review' / 'android'
EDITOR = 'assets/main-eeb31a7b.js'
BRAND = 'Superior Bridge'
DEVICES = {'phone': (390, 844), 'tablet': (800, 1280)}
MIME = {'.js': 'application/javascript', '.mjs': 'application/javascript',
        '.html': 'text/html; charset=utf-8', '.svg': 'image/svg+xml',
        '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm'}


class Server(ThreadingHTTPServer):
    request_queue_size = 64


def handler(source, archive, release_editor):
    class Assets(BaseHTTPRequestHandler):
        def log_message(self, *_):
            pass

        def do_GET(self):
            name = unquote(urlsplit(self.path).path).lstrip('/') or 'index.html'
            if '..' in PurePosixPath(name).parts or '\\' in name or ':' in name:
                self.send_error(400)
                return
            # The original load handler removes the splash. For the first page
            # only, hold the actual async module request until that frame is saved.
            if name == EDITOR:
                release_editor.wait(30)
            try:
                data = archive.read('assets/' + name) if archive else (source / name).read_bytes()
            except (OSError, KeyError):
                self.send_error(404)
                return
            mime = MIME.get(PurePosixPath(name).suffix) or mimetypes.guess_type(name)[0]
            self.send_response(200)
            self.send_header('Content-Type', mime or 'application/octet-stream')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            try:
                self.wfile.write(data)
            except (ConnectionResetError, BrokenPipeError, ConnectionAbortedError):
                pass  # The previous context may close during an editor worker request.
    return Assets


def settle(page):
    page.evaluate("""async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }""")


def review(browser, url, release_editor, records, device, orientation, theme):
    width, height = DEVICES[device]
    if orientation == 'landscape':
        width, height = height, width
    first = not release_editor.is_set()
    case = f'{device}-{orientation}-{theme}'
    errors = []
    with browser.new_context(locale='es-ES', viewport={'width': width, 'height': height},
                             is_mobile=True, has_touch=True, device_scale_factor=1,
                             color_scheme=theme, service_workers='block') as context:
        context.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
        page = context.new_page()
        page.set_default_timeout(25000)
        page.on('pageerror', lambda exc: errors.append(str(exc)))

        def capture(view, **details):
            settle(page)
            assert not errors, (case, errors)
            size = page.evaluate('[innerWidth,innerHeight]')
            assert size == [width, height], (case, size)
            output = OUTPUT / f'{case}-{view}.png'
            data = page.screenshot(path=output, type='png', full_page=False)
            records.append({'path': output.relative_to(ROOT).as_posix(), 'case': case, 'view': view,
                            'viewport': size, 'sha256': sha256(data).hexdigest(), **details})
            print(output.relative_to(ROOT).as_posix(), flush=True)

        page.goto(url + 'index.html', wait_until='commit')
        if first:
            try:
                splash = page.locator('.initial-boot:not(.complete)')
                splash.get_by_text(BRAND, exact=True).wait_for()
                splash.locator('img').evaluate('image => image.decode()')
                capture('splash', delayed=EDITOR)
            finally:
                release_editor.set()
        page.locator('.initial-boot').wait_for(state='detached')
        page.get_by_text('Nuevo proyecto', exact=True).first.wait_for()
        page.wait_for_function("typeof window.openWorkshop==='function' && document.title.includes('Superior Bridge')")
        page.wait_for_function('mode => document.body.dataset.superiorTheme === mode', arg=theme)
        assert page.evaluate('BridgeLocale.code') == 'es'
        logo = page.locator('.projects-container img[src$="/img/superior.png"]').first
        logo.evaluate('image => image.decode()')
        name = page.locator('.projects-container h1')
        assert name.inner_text() == BRAND
        box = logo.bounding_box()
        assert box and box['y'] >= -1 and box['y'] + box['height'] <= height, (case, box)
        create = page.get_by_text('Nuevo proyecto', exact=True).first
        settle(page)
        page.wait_for_function('''el => {
            const r = el.getBoundingClientRect()
            return el.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2))
        }''', arg=create.element_handle(), timeout=5000)
        social = page.locator('.sidebar-button:has(.mdi-link-variant)').first
        assert social.evaluate('e => getComputedStyle(e).backgroundColor') == 'rgb(229, 9, 20)', case
        capture('home', title=page.title())

        # This is exactly the entry point used by the Android Crear button.
        page.evaluate("window.openWorkshop('Crear')")
        panel = page.locator('[data-script-workshop] dialog[open]')
        panel.get_by_text('Tu primer add-on', exact=True).wait_for()
        primary = panel.get_by_role('button', name='Inicio rápido', exact=True)
        primary.wait_for()
        settle(page)
        styles = panel.evaluate("""dialog => {
            const active=dialog.querySelector('nav .active'), primary=dialog.querySelector('main button.primary');
            const box=primary.getBoundingClientRect(), content=dialog.querySelector('main');
            return {active:active.textContent, primary:getComputedStyle(primary).backgroundColor,
                    link:getComputedStyle(active).color, fits:content.scrollTop===0 && content.scrollWidth<=content.clientWidth+1 &&
                    box.top>=content.getBoundingClientRect().top-1 && box.bottom<=content.getBoundingClientRect().bottom+1};
        }""")
        assert styles['active'] == 'Crear' and styles['primary'] == 'rgb(229, 9, 20)', (case, styles)
        expected = 'rgb(255, 68, 85)' if theme == 'dark' else 'rgb(160, 0, 18)'
        assert styles['link'] == expected and styles['fits'], (case, styles)
        close = panel.locator('#close').bounding_box()
        assert close and close['y'] >= 0 and close['x'] + close['width'] <= width + 1, (case, close)
        capture('create', **styles)

        if first:
            panel.get_by_role('button', name='Cerrar', exact=True).click()
            panel.wait_for(state='hidden')
            # On a phone the wide toolbar is hidden. Use the editor's registered
            # About action, without editing the DOM or duplicating the dialog.
            page.evaluate("""async () => {
              const app=await (await import('/assets/main-eeb31a7b.js')).A.getApp();
              const about=app.actionManager.getAllActions().find(a => a.config?.name==='actions.about.name');
              if (!about) throw Error('About action not registered');
              await about.config.onTrigger();
            }""")
            about = page.locator('.superior-about')
            about.get_by_text(BRAND, exact=True).wait_for()
            credits = about.inner_text().lower()
            assert all(label in credits for label in ('ime', 'hirxs', 'bridge-core', '2.7.54')), credits
            page.wait_for_timeout(350)  # Let the real dialog transition finish.
            capture('about')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', nargs='?', type=Path, default=ROOT / 'app' / 'assets')
    args = parser.parse_args()
    source = args.source.resolve()
    archive = ZipFile(source) if source.is_file() else nullcontext()
    executable = os.environ.get('CHROME') or str(Path(os.environ.get('ProgramFiles(x86)', 'C:/Program Files (x86)'))
                                                  / 'Microsoft/Edge/Application/msedge.exe')
    OUTPUT.mkdir(parents=True, exist_ok=True)
    entries = []
    report = {'source': source.name, 'simulation': 'Edge Chromium, mobile viewport, touch, es-ES, DPR 1',
              'nativeAndroidVerified': False, 'screens': entries}
    gate = Event()
    with archive as apk, sync_playwright() as pw:
        if apk:
            report['apkSha256'] = sha256(source.read_bytes()).hexdigest()
        for name in ('index.html', EDITOR, 'img/superior.png'):
            if apk:
                apk.getinfo('assets/' + name)
            elif not (source / name).is_file():
                raise FileNotFoundError(name)
        with Server(('127.0.0.1', 0), handler(source, apk, gate)) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            origin = f'http://127.0.0.1:{server.server_port}/'
            browser = pw.chromium.launch(executable_path=executable)
            report['browserVersion'] = browser.version
            try:
                for device in DEVICES:
                    for direction in ('portrait', 'landscape'):
                        for scheme in ('dark', 'light'):
                            review(browser, origin, gate, entries, device, direction, scheme)
            finally:
                gate.set()
                browser.close()
                server.shutdown()
    assert len(entries) == 18
    (OUTPUT / 'summary.json').write_text(json.dumps(report, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')
    print('18 web screenshots verified. Native Android UI was not captured.')


if __name__ == '__main__':
    main()
