"""Exercise the packaged UI, real Dash, durable IDB and isolated target adapters."""
import sys,io,base64,json
from zipfile import ZipFile
from pathlib import Path
import browser

SETUP=r"""async pc=>{
 const {A}=await import('/assets/main-eeb31a7b.js');
 const app=await A.getApp();await app.projectManager.projectReady.fired;
 const root={id:'test-root',label:pc?'Minecraft Bedrock · GDK':'com.mojang'};
 const disk=new Map(),writes=[];
 window.proof={disk,writes};
 window.MinecraftTarget={
  list:async()=>[root],pick:async()=>root,game:async()=>true,
  scan:async()=>[...disk].filter(([path])=>path.endsWith('/manifest.json')).map(([path,value])=>({
   path:path.slice(0,-14),manifest:JSON.parse(new TextDecoder().decode(value))})),
  read:async(id,path)=>disk.get(path)??null,
  hashes:async(id,paths)=>Promise.all(paths.map(p=>LiveSync.sha(disk.get(p)))),
  async write(id,path,expected,data){
   if(id!==root.id||await LiveSync.sha(disk.get(path))!==expected)throw Error('conflict');
   writes.push(path);if(data===null)disk.delete(path);else disk.set(path,data);
  },
  async deploy(blob,name){proof.archive=await blob.arrayBuffer();return true},
  async release(id){proof.released=id}
 };
 await CreationFiles.quick(app,{name:'Forest Workshop',namespace:'forest',author:'IMe',scripts:true});
 const project=proof.project=app.project,fs=project.fileSystem;
 proof.save=async(value)=>{
  const file='BP/scripts/main.js';
  await fs.writeFile(file,value);
  await project.updateFile(project.absolutePath(file));
 };
 proof.bp=await fs.readFile('BP/manifest.json').then(f=>f.text());
 proof.rp=await fs.readFile('RP/manifest.json').then(f=>f.text());
 await LiveSyncUI.open();
}"""
def exercise(p,pc,out,locale):
    panel=p.locator('[data-live-panel]')
    platform='windows' if pc else 'phone'
    p.on('dialog',lambda d:d.accept())
    p.on('pageerror',lambda e:print('JS error',str(e)[:300],flush=True))
    p.set_default_timeout(30000)
    def btn(action):
        return panel.locator('button[data-action="'+action+'"]').first
    def tap(action):
        btn(action).click()
        p.wait_for_function('!LiveSyncUI.busy()',timeout=70000)
    def shot(id):
        p.wait_for_timeout(200)
        assert panel.locator('dialog').evaluate('d=>d.scrollWidth<=d.clientWidth+1&&d.getBoundingClientRect().bottom<=innerHeight+2')
        p.screenshot(path=out/(platform+'-'+id+'.png'))
    try:
        p.evaluate(SETUP,pc)
        btn('link').wait_for()
        shot('link')
        if not pc:
            tap('quick')
            shot('quick')
            tap('send')
            result=p.evaluate("""async()=>{
             const b=proof.archive,fs=proof.project.fileSystem;
             return [await new Promise(done=>{const r=new FileReader();r.onload=()=>done(r.result.split(',')[1]);r.readAsDataURL(new Blob([b]))}),proof.bp,proof.rp,
              await fs.readFile('BP/manifest.json').then(f=>f.text())===proof.bp,
              await fs.readFile('RP/manifest.json').then(f=>f.text())===proof.rp]
            }""")
            assert all(result[3:])
            with ZipFile(io.BytesIO(base64.b64decode(result[0]))) as z:
                assert set(z.namelist())=={'BP.mcpack','RP.mcpack'}
                m=[]
                for name in ('BP.mcpack','RP.mcpack'):
                    with ZipFile(io.BytesIO(z.read(name))) as pack:
                        m.append(json.loads(pack.read('manifest.json')))
                        assert not any(k.endswith('.ts') or '.bridge' in k for k in pack.namelist())
                        assert pack.testzip() is None
                for pack,source in zip(m,result[1:3]):
                    h=json.loads(source)['header']
                    assert h['uuid']==pack['header']['uuid'] and h['version']<pack['header']['version']
                assert not any(k.endswith('.ts') or '.bridge' in k for k in z.namelist())
            assert 'importación' in panel.locator('dialog').inner_text()
            print('Quick Deploy ZIP, UUIDs, higher versions and source preservation verified',flush=True)
        tap('link')
        print(platform,'preview',panel.locator('dialog').inner_text()[:330],flush=True)
        assert p.evaluate('proof.writes.length===0')
        shot('preview')
        tap('apply')
        assert p.evaluate('proof.writes.length>2')
        shot('sync')
        n=p.evaluate('proof.writes.length')
        panel.locator('select[data-action=auto]').select_option('save')
        p.wait_for_function('!LiveSyncUI.busy()')
        p.evaluate("""proof.save('export const hours = 5;')""")
        p.wait_for_function('n=>proof.writes.length===n+1&&!LiveSyncUI.busy()',arg=n,timeout=40000)
        assert p.evaluate("proof.writes.at(-1).endsWith('/scripts/main.js')")
        print('incremental',platform,p.evaluate("proof.writes.at(-1)"),flush=True)
        assert '/reload' in panel.locator('dialog').inner_text()
        shot('reload')
        tap('history')
        shot('history')
        tap('undo')
        assert p.evaluate('proof.writes.length')==n+2
        # A refresh-only link must ignore a normal save, then compile the saved value.
        panel.locator('select[data-action=auto]').select_option('refresh')
        p.wait_for_function('!LiveSyncUI.busy()')
        p.evaluate("proof.save('export const hours = 9;')")
        p.wait_for_timeout(1100)
        assert p.evaluate('proof.writes.length')==n+2
        p.evaluate('proof.project.refresh()')
        p.wait_for_function('n=>proof.writes.length===n+3&&!LiveSyncUI.busy()',arg=n,timeout=30000)
        print('refresh synchronized',platform,flush=True)
        panel.locator('select[data-action=auto]').select_option('manual')
        p.wait_for_function('!LiveSyncUI.busy()')
        p.evaluate("proof.save('export const hours = 10;')")
        tap('sync')
        p.evaluate("proof.disk.set(proof.writes.at(-1),new TextEncoder().encode('external'))")
        tap('apply')
        assert p.evaluate("new TextDecoder().decode(proof.disk.get(proof.writes.at(-1)))")== 'external'
        assert panel.locator('.warning').count()>0
        p.evaluate('''async()=>{
          const scan=MinecraftTarget.scan;
          proof.reset=()=>{MinecraftTarget.scan=scan};
          MinecraftTarget.scan=async()=>{throw Error('permission')};
        }''')
        tap('full')
        assert btn('retry').is_visible()
        p.evaluate('proof.reset()')
        tap('disconnect')
        assert p.evaluate('proof.released')=='test-root'
        if not pc:
            p.set_viewport_size({'width':830,'height':390})
            shot('landscape')
        tap('quality0')
        p.locator('[data-quality-panel] dialog').wait_for()
        print(platform,'preview, save, backup, undo, external conflict, disconnect and diagnostics passed',flush=True)
    except Exception:
        p.screenshot(path=out/(platform+'-error.png'))
        if panel.count():print(panel.locator('dialog').inner_text()[:1400],flush=True)
        print(p.evaluate('''()=>[LiveCompiler.project(),LiveSyncUI.busy(),window.proof?.writes]'''),flush=True)
        raise

if __name__=='__main__':
    browser.exercise=exercise
    out=Path('build/live');out.mkdir(exist_ok=True,parents=True)
    with browser.sync_playwright() as pw:
        for i,f in enumerate(sys.argv[1:]):
            if f!='-':browser.run(pw,Path(f),i==1,out)
