"""Verify packaged Monaco with real IndexedDB and isolated project files."""
from pathlib import Path
import sys
import browser


def exercise(page, pc, out, locale):
    page.set_default_timeout(60000)
    page.on('dialog', lambda dialog: dialog.accept())
    page.evaluate("""async()=>{
      const {A}=await import('/assets/main-eeb31a7b.js')
      const app=await A.getApp()
      await app.projectManager.projectReady.fired
      await CreationFiles.quick(app,{name:'Draft QA',namespace:'dr',author:'Superior Bridge',scripts:true})
      const pr=app.project,fs=pr.fileSystem,path='BP/scripts/recover.js'
      window.rescueProbe={pr,fs,path,read:async()=>(await fs.readFile(path)).text()}
      await fs.writeFile(path,'// original')
      await pr.openFile(await fs.getFileHandle(path),{isTemporary:false})
    }""")
    page.evaluate("""async()=>{
      const {pr,path}=rescueProbe
      for(let i=0;i<500;i++){
        const tab=await pr.getFileTabWithPath(pr.absolutePath(path))
        if(tab?.editorModel&&tab.modelLoaded.hasFired){rescueProbe.tab=tab;return}
        await new Promise(resolve=>setTimeout(resolve,75))
      }
      throw Error('Monaco activation timed out')
    }""")
    page.evaluate("""async()=>{
      const {tab,fs,path}=rescueProbe
      tab.editorModel.setValue('// local – 丘')
      await fs.writeFile(path,'// changed externally')
      await tab.saveFile()
      if(!tab.isUnsaved||await rescueProbe.read()!=='// changed externally')throw Error('overwrote another writer')
      const old=HTMLAnchorElement.prototype.click
      let download
      HTMLAnchorElement.prototype.click=function(){download=fetch(this.href).then(x=>x.text())}
      try{
        await tab.saveAs()
        if(await download!=='// local – 丘'||!tab.isUnsaved)throw Error('Save As did not copy the current buffer')
      }finally{HTMLAnchorElement.prototype.click=old}
      const recovery=await import('/code-rescue.js')
      recovery.detach(tab)
      tab.editorModel.setValue('// changed externally')
      tab.setIsUnsaved(false)
      rescueProbe.reopen=recovery.opened(tab,await rescueProbe.read())
    }""")
    dialog = page.locator('dialog[open]').filter(has=page.locator('textarea[readonly]')).last
    dialog.wait_for()
    assert dialog.locator('textarea').input_value() == '// local – 丘'
    dialog.locator('button').first.click()
    page.evaluate("""async()=>{
      await rescueProbe.reopen
      const {tab}=rescueProbe
      if(tab.editorModel.getValue()!=='// local – 丘'||!tab.isUnsaved||await rescueProbe.read()!=='// changed externally')throw Error('restore')
      await tab.saveFile()
      if(tab.isUnsaved||await rescueProbe.read()!=='// local – 丘')throw Error('confirmed save')
      const write=tab.writeFile.bind(tab)
      tab.writeFile=async bytes=>{
        tab.editorModel.setValue('// edited during save')
        return write(bytes)
      }
      tab.editorModel.setValue('// submitted')
      await tab.saveFile()
      if(!tab.isUnsaved||await rescueProbe.read()!=='// submitted')throw Error('edit marked clean')
      tab.writeFile=write
      await tab.saveFile()
      if(tab.isUnsaved||await rescueProbe.read()!=='// edited during save')throw Error('retry')
    }""")
    print(locale, 'Monaco external write guard, draft review, restore, concurrent edits and retry passed')


if __name__ == '__main__':
    browser.exercise = exercise
    with browser.sync_playwright() as engine:
        for i, argument in enumerate(sys.argv[1:] or ['app/assets']):
            if argument != '-':
                browser.run(engine, Path(argument), i == 1, None)
