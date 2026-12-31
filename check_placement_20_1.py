"""Check native block placement in trusted packaged editors with offline Chromium.

Run from the repository root with CHROME and Playwright configured.
Use --strict to require the new diagnostics, fix previews and Monaco suggestions.
Pass --addon PATH to save the verified, unmodified Android compiler output once.
"""
import argparse
import base64
import io
import json
from pathlib import Path
from tempfile import TemporaryDirectory
from zipfile import ZipFile

from quality import browser


SETUP = r"""async () => {
 const api=await import('/assets/main-eeb31a7b.js')
 const app=await api.A.getApp()
 await app.projectManager.projectReady.fired
 await CreationFiles.quick(app,{name:'SB Placement Lab',namespace:'sbrot',author:'IMe',scripts:false})
 const pr=app.project,fs=pr.fileSystem
 const write=async (path,data)=>{
  await fs.getDirectoryHandle(path.slice(0,path.lastIndexOf('/')),{create:true})
  await fs.writeFile(path,data instanceof Uint8Array?data:JSON.stringify(data,null,2))
 }
 const direction='minecraft:placement_direction',position='minecraft:placement_position',
  cardinal='minecraft:cardinal_direction',sixteen='minecraft:sixteen_way_rotation',
  half='minecraft:vertical_half',geo='minecraft:geometry',link='n_way_visual_rotation',
  block='minecraft:block',multi='minecraft:multi_block',transform='minecraft:transformation'
 const path=n=>'BP/blocks/'+n+'.json',docs={},atlas={},names=['four','sixteen','half','both']
 const sides=['up','down','north','east','south','west']
 const cube=(origin,size)=>({origin:[origin[0],origin[1],-origin[2]-size[2]],size,uv:Object.fromEntries(sides.map(s=>[s,{uv:[0,0],uv_size:[16,16]}]))})
 // Separate cubes, asymmetric from above. A low plinth and a raised arrow facing north (-Z).
 const arrow={format_version:'1.12.0',[geo]:[{description:{identifier:'geometry.sbrot.arrow',
   texture_width:16,texture_height:16},bones:[{name:'arrow',pivot:[0,0,0],cubes:[
    cube([-6,0,-6],[12,3,12]),cube([-1,3,-6],[2,5,8]),
    cube([-5,3,2],[10,5,1]),cube([-4,3,3],[8,5,1]),cube([-3,3,4],[6,5,1]),
    cube([-2,3,5],[4,5,1]),cube([-1,3,6],[2,5,1])]}]}]}
 await write('RP/models/blocks/arrow.geo.json',arrow)
 for(const [i,n] of names.entries()){
  const id='sbrot:'+n,alias='sbrot_'+n,key=i===0?cardinal:sixteen,traits={}
  const g={identifier:'geometry.sbrot.arrow'},perms=[]
  if(i!==2)traits[direction]={enabled_states:[key],y_rotation_offset:180}
  if(i===1||i===3)g[link]={y:sixteen}
  if(!i)for(const [j,dir] of ['north','east','south','west'].entries())perms.push({
    condition:"q.block_state('"+cardinal+"') == '"+dir+"'",components:{[transform]:{rotation:[0,[0,270,180,90][j],0]}}})
  if(i>=2){
   traits[position]={enabled_states:[half]}
   perms.push({condition:"q.block_state('"+half+"') == 'top'",
    components:{[transform]:{translation:[0,0.5,0]},'minecraft:light_emission':13}})
  }
  const box={origin:[-6,0,-6],size:[12,8,13]}
  const components={[geo]:g,'minecraft:material_instances':{'*':{texture:alias,render_method:'opaque'}},
    'minecraft:collision_box':box,'minecraft:selection_box':box}
  const body={description:{identifier:id,traits,menu_category:{category:'construction'}},components}
  if(perms.length)body.permutations=perms
  docs[n]={format_version:'1.26.40',[block]:body}
  await write(path(n),docs[n])
  atlas[alias]={textures:'textures/blocks/'+alias}
  const color=['2478eaff','fb9322ff','50ce42ff','a449ecff'][i]
  await write('RP/textures/blocks/'+alias+'.png',MobileArt.png({art:color.repeat(256)},'block'))
 }
 await write('RP/textures/terrain_texture.json',{resource_pack_name:'sbrot',texture_name:'atlas.terrain',texture_data:atlas})
 for(const pack of ['BP','RP']){
  const filename=pack+'/manifest.json',doc=await fs.readJSON(filename)
  doc.header.min_engine_version=[1,26,40]
  doc.header.name='SB Placement Lab '+pack
  await write(filename,doc)
 }
 await pr.refresh()
 const monaco=(await import('/assets/editor.main-c14c3b31.js')).e
 const editors=[]
 const sub=monaco.editor.onDidCreateEditor(e=>editors.push(e))
 const raw=await LiveCompiler.build(true)
 const output=LiveSync.output(raw).files
 const report=await SBBlockAssist.check(pr,output)
 const bytes=await api.mobileCompile(pr)
 const ctx=await (await import('/quality-core.js')).snapshot(pr)
 const {analyze,plan}=await import('/quality-core.js'),{audit}=await import('/block-review.js')
 const caseResult=async (name,doc)=>{
  const files=new Map(ctx.files),src=path('both'),text=JSON.stringify(doc,null,2)
  files.set(src,text)
  const outputCopy=new Map(output),entry=[...output.keys()].find(p=>p.endsWith('/blocks/both.json'))
  if(!entry)throw Error('missing block')
  outputCopy.set(entry,new TextEncoder().encode(text))
  const run={...ctx,files}
  const quality=await analyze(run,{scripts:false})
  const review=await audit(run,outputCopy,{source:quality})
  const rows=review.findings.filter(x=>x.path===src&&x.code.startsWith('block.placement.'))
  const after=plan(files,rows)
  const fixes=after.map(x=>SuperiorBedrock.inspect(JSON.parse(x.text)).map(v=>v.code))
  if(files.get(src)!==text)throw Error('unapproved change')
  return {name,rows:rows.map(x=>[x.code,x.component,x.message,x.solution,x.line,x.keys,!!x.placementExample]),fixes}
 }
 const examples=[]
 async function test(name,apply){
  const doc=JSON.parse(JSON.stringify(docs.both)),body=doc[block]
  apply(body.description.traits,body.components,body.permutations[0],doc)
  examples.push(await caseResult(name,doc))
 }
 await test('rotation_missing',t=>delete t[direction])
 await test('half_missing',t=>delete t[position])
 await test('value',(t,c,p)=>p.condition="query.block_state( 'minecraft:vertical_half' )  == 'upper'")
 await test('trait',t=>{t[direction].enabled_states.push(half);delete t[position]})
 await test('multi',t=>t[multi]={direction:'up',enabled_states:['minecraft:multi_block_part']})
 await test('permutation',(t,c,p)=>p.components[geo]=c[geo])
 for(const minor of [40,50,60,70])await test('valid_'+minor,(t,c,p,d)=>d.format_version='1.26.'+minor)
 await test('valid_logic',(t,c,p)=>{delete c[geo][link];p.condition="query.block_state('minecraft:vertical_half') == 'bottom'"})
 await test('valid_dynamic',(t,c,p)=>p.condition="q.block_state('minecraft:vertical_half') == variable.target")
 const losses=[]
 for(const change of [(t,c,p)=>delete t[direction],(t,c,p)=>delete t[position],
   (t,c,p)=>delete c[geo][link],(t,c,p)=>p.condition="q.block_state('minecraft:vertical_half') == 'bottom'"]){
  const doc=JSON.parse(JSON.stringify(docs.both)),body=doc[block],damaged=new Map(output)
  change(body.description.traits,body.components,body.permutations[0])
  damaged.set([...output.keys()].find(p=>p.endsWith('/blocks/both.json')),new TextEncoder().encode(JSON.stringify(doc)))
  const r=await audit(ctx,damaged)
  losses.push(r.findings.filter(x=>x.code.startsWith('dist.')&&x.path===path('both')).map(x=>x.code))
 }
 window.lab={pr,fs,path:path('both'),doc:docs.both,editors,sub}
 await pr.openFile(await fs.getFileHandle(lab.path),{isTemporary:false})
 return {docs,examples,losses,findings:report.findings.map(x=>[x.code,x.path,x.message]),
  addon:btoa(Array.from(bytes,x=>String.fromCharCode(x)).join(''))}
}"""

SUGGEST = r"""async name=>{
 const {pr,path,doc,editors}=lab
 let ed
 for(let i=0;i<600;i++){
  const tab=await pr.getFileTabWithPath(pr.absolutePath(path))
  if(tab?.editorModel&&tab.modelLoaded.hasFired)
   ed=editors.find(e=>e.getModel()===tab.editorModel&&e.getDomNode()?.isConnected)
  if(ed)break
  await new Promise(r=>setTimeout(r,75))
 }
 if(!ed)throw Error('Monaco document did not open')
 lab.sub.dispose()
 const model=ed.getModel()
 ed.focus()
 ed.trigger('keyboard','hideSuggestWidget',{})
 doc['minecraft:block'].permutations[0].condition="query.block_state( '"+name+"' ) == "
 model.setValue(JSON.stringify(doc,null,2))
 await new Promise(r=>setTimeout(r,300))
 ed.setPosition(model.getPositionAt(model.getValue().indexOf('== ')+3))
 // A newly opened JSON tab can still be loading its worker or restoring focus.
 for(let i=0;i<200;i++){
  if(i===0||i===90){
   ed.focus()
   ed.setPosition(model.getPositionAt(model.getValue().indexOf('== ')+3))
   await ed.getAction('editor.action.triggerSuggest').run()
  }
  await new Promise(r=>setTimeout(r,50))
  const controller=ed.getContribution('editor.contrib.suggestController')
  const m=controller?.model??controller?._model
  const items=(m?.completionModel??m?._completionModel)?.items
  if(items?.length)return items.map(item=>item.completion.label).slice(0,32)
 }
 return []
}"""

EXPECTED = dict(rotation_missing=['missing'], half_missing=['missing'], value=['value'],
                trait=['trait'], multi=['multi_trait', 'multi_direction', 'multi_visual'],
                permutation=['permutation'])


def exercise(page, pc, out, locale):
    label = "Windows" if pc else "Android"
    page.set_default_timeout(60000)
    result = page.evaluate(SETUP)
    print(label, 'Valid pack findings', result['findings'], flush=True)
    assert not any(code.startswith('block.placement.') for code, *_ in result['findings'])
    assert all(result['losses']), result['losses']
    binary = base64.b64decode(result['addon'])
    with ZipFile(io.BytesIO(binary)) as archive:
        assert archive.testzip() is None
        entries = archive.namelist()
        for name, doc in result['docs'].items():
            entry = next(n for n in entries if n.endswith('/blocks/'+name+'.json'))
            assert json.loads(archive.read(entry)) == doc
            assert any(n.endswith('/textures/blocks/sbrot_'+name+'.png') for n in entries)
        assert any(n.endswith('/models/blocks/arrow.geo.json') for n in entries)
    gaps = []
    for case in result['examples']:
        name, rows = case['name'], case['rows']
        expected = EXPECTED.get(name, [])
        actual = [r[0].split('.')[-1] for r in rows]
        if expected:
            print(label, name, actual, [r[2] for r in rows], flush=True)
        if sorted(expected) != sorted(actual):
            gaps.append(name)
        if not expected:
            assert not actual, (name, rows)
        assert all(r[1] and r[2] and r[3] and r[4] >= 1 and r[5] for r in rows), rows
        if rows and name in ('rotation_missing','half_missing','value','permutation'):
            assert case['fixes'] == [[]], case
        if rows and name in ('multi','trait'):
            assert all(r[6] for r in rows), rows
    for state, values in [('vertical_half', ["'top'", "'bottom'"]),
                          ('sixteen_way_rotation', list(map(str, range(16))))]:
        labels = page.evaluate(SUGGEST, 'minecraft:'+state)
        print(label, 'Monaco', state, labels, flush=True)
        if not set(values).issubset(labels):
            gaps.append(state)
    print(label, '4 compiled blocks, 4 detected output losses. Gaps', gaps, flush=True)
    return binary, gaps


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('apk', type=Path)
    cli.add_argument('portable', type=Path)
    cli.add_argument('--strict', action='store_true')
    cli.add_argument('--addon', type=Path)
    args = cli.parse_args()
    if not __debug__:
        raise RuntimeError('Run without -O')
    browser.exercise = exercise
    with TemporaryDirectory() as folder, browser.sync_playwright() as pw:
        first, second = [browser.run(pw, package, pc, Path(folder))
                         for pc, package in [(False,args.apk),(True,args.portable)]]
    if args.strict:
        assert not first[1] and not second[1], (first[1], second[1])
    if args.addon:
        with args.addon.open('xb') as stream:
            stream.write(first[0])
        print('Saved Android output', args.addon)


if __name__ == '__main__':
    main()
