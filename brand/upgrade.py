"""Load a local theme extension across two APKs in the same isolated WebView profile."""
from pathlib import Path
from tempfile import TemporaryDirectory
import sys

from playwright.sync_api import sync_playwright

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from transfer9 import launch

APP = """async () => {
  const app = await (await import('/assets/main-eeb31a7b.js')).A.getApp();
  await app.extensionLoader.fired;
  return app;
}"""

INSTALL = """async () => {
  const app = await window.getQAApp();
  const fs = app.fileSystem;
  const base = '~local/extensions/qa-theme';
  await fs.getDirectoryHandle(base + '/themes', {create:true});
  await fs.writeFile(base + '/manifest.json', JSON.stringify({
    id:'qa.theme', name:'Test palette', version:'1.0.0', author:'QA', description:'Offline theme fixture'
  }));
  await fs.writeFile(base + '/themes/teal.json', JSON.stringify({
    id:'qa.teal', name:'Teal', colorScheme:'dark',
    colors:{primary:'#16756a',accent:'#70d3bd',background:'#182a29'}
  }));
  localStorage.setItem('bridge.mobile.language','es');
}"""

VERIFY = """async () => {
  const app = await window.getQAApp();
  const themes = app.themeManager;
  const theme = themes.themeMap.get('qa.teal');
  if(!theme || !app.extensionLoader.extensions.has('qa.theme')) throw Error('Extension missing');
  themes.applyTheme(theme);
  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const primary = getComputedStyle(document.querySelector('#app')).getPropertyValue('--v-primary-base').trim();
  return [BridgeLocale.code, localStorage.getItem('bridge.mobile.language'), primary.toLowerCase(),
          theme.getColor('accent'), document.body.dataset.superiorTheme || null];
}"""

if __name__ == '__main__':
    if len(sys.argv)!=3:
        sys.exit('Usage: python brand/upgrade.py previous.apk candidate.apk')
    with TemporaryDirectory(prefix='superior-upgrade-') as td, sync_playwright() as pw:
        profile=Path(td)/'device'
        for index, archive in enumerate(sys.argv[1:]):
            with launch(pw,profile,Path(archive).resolve()) as page:
                page.evaluate("() => { window.getQAApp = "+APP+" }")
                if index == 0:
                    page.evaluate(INSTALL)
                    page.reload()
                    page.evaluate("() => { window.getQAApp = "+APP+" }")
                state=page.evaluate(VERIFY)
                assert state == ['es','es','#16756a','#70d3bd',None], state
                print(Path(archive).name, 'loaded the theme and preference', state)
