"""Regression for simultaneous and independent placement repairs in packaged editors.

Run from the Android source root with CHROME and Playwright configured.
Pass an APK and portable ZIP (or extracted asset directories), then --separate
to apply the move first and enable the missing state in a second review.
"""
import argparse
import json
from pathlib import Path
from tempfile import TemporaryDirectory

import check_placement_20_1 as check
from quality import browser


SETUP = check.SETUP.split(" await pr.refresh()")[0] + """
 const demo=docs.both,file=path('both')
 demo[block].description.traits={[direction]:{enabled_states:[half]}}
 await write(file,demo)
 await pr.refresh()
 window.lab={fs,pr,file,
  read:async()=>ScriptFiles.decode(await (await fs.readFile(file)).arrayBuffer()),
  review:async()=>{const output=LiveSync.output(await LiveCompiler.build(true)).files
   const rows=(await SBBlockAssist.check(pr,output)).findings
   return rows.filter(x=>x.path===file&&x.code.startsWith('block.placement.')).map(x=>x.code)
  }}
 await QualityUI.open(pr)
 return lab.read()
}"""

OPEN = """async()=>{
 const {pr,file,fs}=lab
 await pr.openFile(await fs.getFileHandle(file),{isTemporary:false})
 for(let i=0;i<300;i++){
  const tab=await pr.getFileTabWithPath(pr.absolutePath(file))
  if(tab?.editorModel&&tab.modelLoaded.hasFired&&tab===pr.tabSystem.selectedTab){
   const model=tab.editorModel
   lab.buffer={model,tab,path:file}
   return model.getValue()
  }
  await new Promise(r=>setTimeout(r,80))
 }
 throw Error('Monaco tab unavailable')
}"""
DIR = 'minecraft:placement_direction'
POS = 'minecraft:placement_position'
TURN = 'minecraft:sixteen_way_rotation'
HALF = 'minecraft:vertical_half'
EXPECTED = {DIR: {'enabled_states': [TURN]}, POS: {'enabled_states': [HALF]}}


def exercise(page, pc, out, locale, separate):
    page.set_default_timeout(30000)
    page.on('dialog', lambda dialog: dialog.accept())
    label = 'Windows' if pc else 'Android'
    source = page.evaluate(SETUP)
    panel = page.locator('[data-quality-panel]')
    checkboxes = panel.locator('input[type=checkbox]')
    diffs = panel.locator('.diff')
    missing = panel.locator('[data-code="block.placement.missing"]')
    wrong = panel.locator('[data-code="block.placement.trait"]')

    def button(en, es):
        return panel.get_by_role('button', name=en if pc else es, exact=True).first

    apply = button('Back up and apply', 'Crear copia y aplicar')
    undo = button('Undo last operation', 'Deshacer última operación')
    redo = button('Redo last repair', 'Rehacer la última corrección')

    def preview(count):
        panel.locator('input[type=search]').first.fill('block.placement.')
        panel.locator('section > button.primary').first.click()
        diffs.first.wait_for()
        assert checkboxes.count() == count == panel.locator('input[type=checkbox]:checked').count()

    def expected_after(text, traits):
        assert diffs.count() == 1
        old, new = [diffs.locator('.' + cls).text_content()[2:] for cls in ('minus', 'plus')]
        assert text.count(old) == 1 and json.loads(new) == traits, (old, new)
        return text.replace(old, new)

    wrong.wait_for()
    missing.wait_for()
    assert sorted(page.evaluate('lab.review()')) == ['block.placement.missing', 'block.placement.trait']
    preview(2)
    expected = expected_after(source, EXPECTED)
    assert apply.is_enabled()
    if not pc:
        for width, height in [(808, 390), (390, 440), (390, 808)]:
            page.set_viewport_size({'width': width, 'height': height})
            assert diffs.evaluate('n=>n.scrollWidth<=n.clientWidth+2')
    if separate:
        panel.locator('article').filter(has_text=TURN).locator('input[type=checkbox]').uncheck()
        assert panel.locator('input[type=checkbox]:checked').count() == 1
        previous = expected_after(source, {POS: EXPECTED[POS]})
        apply.click()
        undo.wait_for()
        missing.wait_for()
        assert wrong.count() == 0 and page.evaluate('lab.read()') == previous
        preview(1)
        expected = expected_after(previous, EXPECTED)
    else:
        previous = source
        checkboxes.first.uncheck()
        checkboxes.first.check()
        assert expected_after(source, EXPECTED) == expected
    apply.click()
    undo.wait_for()
    assert page.evaluate('lab.read()') == expected and not wrong.count() and not missing.count()
    undo.click()
    redo.wait_for()
    assert page.evaluate('lab.read()') == previous
    redo.click()
    undo.wait_for()
    assert page.evaluate('lab.read()') == expected
    assert not page.evaluate('lab.review()')
    button('Check again', 'Volver a revisar').click()
    undo.wait_for()
    assert not panel.locator('[data-code^="block.placement."]').count()
    assert page.evaluate('lab.read()') == expected
    panel.locator('button.close').click()
    print(label, 'PASS', 'separate' if separate else 'combined',
          'exact preview, undo/redo, recheck and pre-export review', flush=True)

    # Check actual Monaco undo and stale-version protection without saving the tab.
    page.evaluate(OPEN)
    draft = source.replace('sbrot:both', 'sbrot:draft')
    open_buffer = """async text=>{
     lab.buffer.model.setValue(text)
     await QualityUI.open(lab.pr,0,lab.buffer)
    }"""
    edit = button('Apply to editor and undo there', 'Aplicar al editor y deshacer allí')
    with_offset = json.loads(draft)
    with_offset['minecraft:block']['description']['traits'][DIR]['y_rotation_offset'] = 180
    conflict = json.dumps(with_offset, indent=2)
    page.evaluate(open_buffer, conflict)
    preview(2)
    assert edit.is_enabled()
    panel.locator('article').filter(has_text=TURN).locator('input[type=checkbox]').uncheck()
    assert edit.is_disabled() and not diffs.count()
    assert 'BP/blocks/both.json' in panel.locator('.status').inner_text()
    button('Cancel', 'Cancelar').click()
    missing.wait_for()
    assert page.evaluate('lab.buffer.model.getValue()') == conflict
    assert page.evaluate('lab.read()') == expected
    page.evaluate(open_buffer, draft)
    preview(2)
    fixed = expected_after(draft, EXPECTED)
    page.evaluate("lab.buffer.model.setValue(lab.buffer.model.getValue()+' ')")
    edit.click()
    panel.locator('.status').filter(has_text='changed' if pc else 'cambiaron').wait_for()
    assert page.evaluate('lab.buffer.model.getValue()') == draft + ' '
    page.evaluate('QualityUI.open(lab.pr,0,lab.buffer)')
    preview(2)
    edit.click()
    panel.wait_for(state='detached')
    assert page.evaluate('lab.buffer.model.getValue()') == fixed + ' '
    assert page.evaluate('lab.read()') == expected
    page.evaluate('lab.buffer.model.undo()')
    assert page.evaluate('lab.buffer.model.getValue()') == draft + ' '
    assert page.evaluate('lab.read()') == expected
    print(label, 'PASS conflict cancellation, unsaved tab, stale preview rejection and Monaco undo', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('android', type=Path)
    parser.add_argument('windows', type=Path)
    parser.add_argument('--separate', action='store_true')
    args = parser.parse_args()
    browser.exercise = lambda *p: exercise(*p, separate=args.separate)
    with TemporaryDirectory() as temp, browser.sync_playwright() as pw:
        for pc, source in enumerate([args.android, args.windows]):
            if str(source) != '-':
                browser.run(pw, source, bool(pc), Path(temp))
