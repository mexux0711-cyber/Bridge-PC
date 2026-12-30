"""Run compiled-byte and cancellation checks in disposable offline editor profiles.
From the Android checkout with Playwright and CHROME configured, run
python quality/custom-dist-browser.py mobile.apk portable.zip
Both profiles run packaged browser assets. No add-on code or game client runs.
"""
import base64
import io
import json
import runpy
import sys
from pathlib import Path
from zipfile import ZipFile

import browser

QA = Path(__file__).resolve().parent
setup = runpy.run_path(str(QA / 'block-deploy.py'))['setup'].replace('scripts:false', 'scripts:true')
custom = 'garden:chime'
helper = '''import { system } from "@minecraft/server";
system.beforeEvents.startup.subscribe(({ blockComponentRegistry: blocks }) => {
  blocks.registerCustomComponent("garden:chime", { onPlace() { console.warn("placed"); } });
});
'''


def exercise(page, pc, out, locale):
    page.set_default_timeout(45000)
    fixture = lambda name: json.loads((QA / ('block-rules-' + name + '.json')).read_text('utf8'))
    block = fixture('repaired')
    block['minecraft:block']['components'][custom] = {'nested': {'volume': 0.4, 'power': False}}
    page.evaluate(setup, [block, fixture('client')])
    result = page.evaluate(r"""async registration=>{
      const {pr,fs,original}=btest
      const manifest=original.modules.find(m=>m.type==='script')
      const entry='BP/'+manifest.entry, dir=entry.slice(0,entry.lastIndexOf('/')+1)
      const helper=dir+'chime.js', code='import "./chime.js";\n'
      const put=async(path,text)=>{await fs.writeFile(path,text);await pr.updateFile(pr.absolutePath(path))}
      await put(helper,registration)
      await put(entry,code)
      const raw=await LiveCompiler.build(true)
      const names=Array.from(raw.keys())
      if(!raw.has(entry)||!raw.has(helper))throw Error('Missing script fixture '+names.join(', '))
      const id=original.header.uuid.toLowerCase()
      const history=()=>LiveState.known([id])
      btest.known=history
      const prior=await history()
      const good=await SBBlockAssist.check(pr,LiveSync.output(raw).files)
      const broken=new Map(raw)
      broken.set(entry,new TextEncoder().encode('export {};\n'))
      const quick=await LiveState.prepareDeploy(broken)
      const quickReport=await SBBlockAssist.check(pr,quick.files)
      const missing=new Map(raw)
      missing.delete(helper)
      const syncReport=await SBBlockAssist.check(pr,LiveSync.output(missing).files)
      const tx={storage:localStorage}
      Object.assign(btest,{entry,helper,code,put,broken,startBlocked(){
        this.pending=SBBlockAssist.packageReview(pr,Object.fromEntries(broken),'BP',tx)
      }})
      return {prior,entry,helper,verified:good.custom?.verified?.length,
        blocked:[good,quickReport,syncReport].map(x=>x.blocked),
        issues:[quickReport,syncReport].map(r=>r.findings.map(i=>i.code))}
    }""", helper)
    assert result['verified'] == 1, result
    assert result['blocked'] == [False, True, True], result
    for rows in result['issues']:
        assert 'dist.custom.block.lost_registration' in rows, result
    review = page.locator('[data-block-review] dialog')
    page.evaluate('btest.startBlocked()')
    review.wait_for()
    row = review.locator('details[data-code="dist.custom.block.lost_registration"]').first
    row.locator('summary').first.click()
    row.locator('details summary').click()
    assert 'chime.js' in row.locator('pre').inner_text()
    assert 'export {}' in row.locator('pre').inner_text()
    assert review.locator('.tools button').count() == 3  # Cancel, review and recheck only.
    assert not review.get_by_text('Export anyway' if pc else 'Exportar de todos modos', exact=True).count()
    review.locator('.tools button').first.click()
    assert page.evaluate('btest.pending') is None
    assert page.evaluate('btest.known()') == result['prior']
    assert page.evaluate('SBBlockAssist.lastReview(btest.pr).findings.some(r=>r.code==="dist.custom.block.lost_registration")')
    page.evaluate('SBBlockAssist.invalidate(btest.pr)')
    assert page.evaluate('SBBlockAssist.lastReview(btest.pr)') is None
    assert page.evaluate('btest.backup()') > 100

    def archive(kind):
        page.evaluate('kind=>btest.start(kind)', kind)
        review.wait_for()
        assert not review.locator('details[data-code*="custom.block."]').count()
        assert review.locator('[data-custom-registrations]').count() == (1 if kind == 'BP' else 0)
        review.locator('.tools button').last.click()
        data = base64.b64decode(page.evaluate('btest.read()'))
        with ZipFile(io.BytesIO(data)) as z:
            assert z.testzip() is None
            if kind == 'BP':
                path = page.evaluate('btest.path')[3:]
                assert json.loads(z.read(path)) == block
                assert z.read(result['entry'][3:]).decode().strip() == 'import "./chime.js";'
                assert z.read(result['helper'][3:]).decode().strip() == helper.strip()
            else:
                assert not any(p.endswith(('tdtd.json', '.js')) for p in z.namelist())

    archive('BP')
    page.evaluate('btest.put(btest.entry, "export {};")')
    archive('RP')  # Detached BP registration must not prevent a resource-only export.
    assert page.evaluate('btest.backup()') > 100
    assert page.evaluate('btest.fs.readJSON(btest.path)') == block
    assert page.evaluate('btest.known()') == result['prior']
    print(locale, 'Registration diff, canceled delivery, backup, BP, RP, Live Sync and Quick Deploy bytes passed')
    return result['blocked']


if __name__ == '__main__':
    browser.exercise = exercise
    out = Path('build/qa191/custom-dist')
    out.mkdir(exist_ok=True, parents=True)
    with browser.sync_playwright() as pw:
        mobile = browser.run(pw, Path(sys.argv[1] if len(sys.argv) > 1 else 'app/assets'), False, out)
        if len(sys.argv) > 2:
            assert mobile == browser.run(pw, Path(sys.argv[2]), True, out)
