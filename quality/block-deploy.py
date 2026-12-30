"""Use the production compiler, ZIP writer and preflight UI in disposable browser profiles."""
import io, json, base64, sys
from zipfile import ZipFile
from pathlib import Path
from playwright.sync_api import sync_playwright
import browser

setup=r"""async ([block,client])=>{
 const api=await import('/assets/main-eeb31a7b.js')
 const app=await api.A.getApp()
 await app.projectManager.projectReady.fired
 await CreationFiles.quick(app,{name:'Block output',namespace:'dr',author:'IMe',scripts:false})
 const pr=app.project,fs=pr.fileSystem
 const write=async (path,data)=>{
  await fs.getDirectoryHandle(path.slice(0,path.lastIndexOf('/')),{create:true})
  await fs.writeFile(path,data)
 }
 const path='BP/blocks/refurbished/testa/tdtd.json'
 await write(path,JSON.stringify(block))
 await write('RP/blocks.json',JSON.stringify(client))
 const original=await fs.readJSON('BP/manifest.json')
 await write('RP/textures/terrain_texture.json',JSON.stringify({resource_pack_name:'dr',texture_name:'atlas.terrain',texture_data:{dr_tdtd:{textures:'textures/blocks/dr_tdtd'}}}))
 await write('RP/textures/blocks/dr_tdtd.png',MobileArt.png({art:'7c532fff'.repeat(256)},'block'))
 const save=async doc=>{await write(path,JSON.stringify(doc));await pr.updateFile(pr.absolutePath(path))}
 await pr.refresh()
 window.btest={pr,fs,save,original,path,
 start(kind){this.error='';this.result=api.mobileCompile(pr,true,kind);this.result.then(()=>{this.error='completed without review'},e=>{this.error=e.stack||String(e)})},
 async read(){const b=await this.result;return b?btoa(Array.from(b,x=>String.fromCharCode(x)).join('')):null},
 backup:async()=> (await api.mobileBackup(pr)).length}
 return original.header.uuid
}"""
def exercise(page,pc,out,locale):
    page.set_default_timeout(45000)
    fixture=lambda name:json.loads(Path('quality/block-rules-'+name+'.json').read_text('utf8'))
    name='pc' if pc else 'phone'
    uuid=page.evaluate(setup,[fixture('geometry'),fixture('client')])
    review=page.locator('[data-block-review]')
    def begin(kind=None):
        page.evaluate('kind=>btest.start(kind)',kind)
        page.wait_for_function("btest.error || document.querySelector('[data-block-review]')?.shadowRoot.querySelector('dialog[open]')")
        assert not page.evaluate('btest.error'),page.evaluate('btest.error')
        review.locator('dialog').wait_for()
        return review.locator('dialog').inner_text()
    try:
        result=begin()
        assert 'tdtd.json' in result and review.locator('.warning').count(),result
        page.screenshot(path=out/(name+'-block-review.png'))
        review.locator('button').first.click()
        assert page.evaluate('btest.read()') is None
        assert page.evaluate('btest.backup()')>100
        assert page.evaluate('btest.fs.readJSON(btest.path)')==fixture('geometry')
        page.evaluate('doc=>btest.save(doc)',fixture('repaired'))
        comparisons=[]
        for kind in (None,'BP','RP'):
            text=begin(kind)
            assert not review.locator('.warning').count(),text
            review.locator('button').last.click()
            raw=base64.b64decode(page.evaluate('btest.read()'))
            with ZipFile(io.BytesIO(raw)) as package:
                assert package.testzip() is None
                names=package.namelist()
                if kind:assert 'manifest.json' in names,names
                if kind!='RP':
                    block=next(p for p in names if p.endswith('tdtd.json'))
                    doc=json.loads(package.read(block))
                    assert doc==fixture('repaired'),doc
                    header=json.loads(package.read(block.split('blocks/')[0]+'manifest.json'))['header']
                    assert header['uuid']==uuid
                    comparisons.append(doc)
                if kind!='BP':
                    assert any(p.endswith('dr_tdtd.png') for p in names)
                    assert any(p.endswith('terrain_texture.json') for p in names)
                if kind=='RP':assert not any(p.endswith('tdtd.json') for p in names)
                if kind=='BP':assert not any(p.endswith('dr_tdtd.png') for p in names)
        check=page.evaluate("""async()=>{
         const raw=await LiveCompiler.build(true)
         const output=LiveSync.deploy(raw)
         const report=await SBBlockAssist.check(btest.pr,output.files)
         const path=[...raw.keys()].find(n=>n.endsWith('/tdtd.json'))
         return {errors:report.errors,issues:report.findings.map(x=>[x.code,x.path]),blocks:report.blocks,
          doc:JSON.parse(new TextDecoder().decode(output.files.get(path))),
          manifest:await btest.fs.readJSON('BP/manifest.json'),original:btest.original}
        }""")
        assert not check['errors'] and check['blocks']==1 and check['doc']==comparisons[0],check
        assert check['manifest']==check['original']
        # Use the real compiled files and export review. Canceling must not
        # advance the local version history or mutate the on-disk manifests.
        page.evaluate("""async()=>{btest.raw=Object.fromEntries(await LiveCompiler.build(true))}""")
        versions=[]
        for cancel in [True,False,False]:
            page.evaluate("""()=>{
              const tx=btest.tx={storage:localStorage}
              btest.pending=SBBlockAssist.packageReview(btest.pr,btest.raw,null,tx)
            }""")
            review.locator('dialog').wait_for()
            assert not review.locator('.warning').count(),review.locator('dialog').inner_text()
            buttons=review.locator('button')
            (buttons.first if cancel else buttons.last).click()
            value=page.evaluate("""async()=>{
              const result=await btest.pending
              if(result===null)return null
              const docs=Object.entries(result).filter(([p])=>p.endsWith('/manifest.json'))
                .map(([,b])=>JSON.parse(new TextDecoder().decode(b)))
              const lookup=Object.fromEntries(docs.map(d=>[d.header.uuid,d.header.version]))
              for(const doc of docs)for(const dep of doc.dependencies||[])
                if(lookup[dep.uuid]&&String(dep.version)!==String(lookup[dep.uuid]))throw Error('version mismatch')
              btest.tx.commit()
              return lookup[btest.original.header.uuid]
            }""")
            if cancel:
                assert value is None
            else:
                versions.append(value)
        major,minor,patch=check['original']['header']['version']
        assert versions==[[major,minor,patch+1],[major,minor,patch+2]],versions
        assert page.evaluate("btest.fs.readJSON('BP/manifest.json')")==check['original']
        print(name,'Repeated BP/RP export, dependency versions and cancellation verified')
        print(name,'Dash block review, cancellation, backup, .mcaddon, two .mcpack files, Live Sync and Quick Deploy payload verified')
        return comparisons
    except Exception:
        page.screenshot(path=out/(name+'-deploy-error.png'))
        print(page.evaluate('document.querySelector("[data-block-review]")?.shadowRoot?.textContent?.slice(0,500)'))
        raise

if __name__=='__main__':
    browser.exercise=exercise
    out=Path('build/qa17/captures')
    out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        a=browser.run(pw,Path(sys.argv[1] if len(sys.argv)>1 else 'app/assets'),False,out)
        if len(sys.argv)>2:
            b=browser.run(pw,Path(sys.argv[2]),True,out)
            assert a==b
