// Superior Bridge • IMe and hirxs • GPL-3.0
'use strict'
const assert = require('node:assert/strict')
require('../app/assets/ui-json.js')
const J = globalThis.SBJsonUI
const path = 'RP/ui/demo.json', defs = 'RP/ui/_ui_defs.json', hud = 'RP/ui/hud_screen.json'
const all = new Set(['hud', 'health', 'energy', 'quest', 'score', 'information', 'notification'])
const check = res => {
  assert.deepEqual(res.issues.filter(i => i.severity === 'error'), [])
  return res
}
for (const preset of all) {
  const doc = J.preset(preset, 'demo')
  assert.equal(doc.path, path)
  const {source, files} = check(J.generate(doc))
  assert.equal(files[path], source)
  assert.deepEqual(JSON.parse(files[defs]).ui_defs, ['ui/demo.json'])
  const mount = JSON.parse(files[hud]).root_panel.modifications
  assert.ok(Object.keys(mount[0].value[0])[0].endsWith('@sb_demo.root'))
  const from = J.parse(source, path, {files})
  assert.equal(check(J.generate(from, {files})).source, source)
  assert.equal(check(J.generate(doc, {files})).source, source)
  const merged = {...files, ...check(J.generate(doc, {files})).files}
  assert.equal(JSON.parse(merged[hud]).root_panel.modifications.length, 1)
  assert.equal(JSON.parse(merged[defs]).ui_defs.length, 1)
  assert.equal(source.includes('locked'), false)
  if (preset === 'hud') {
    assert.ok(source.includes('#exp_progress'))
    assert.ok(source.includes('"anim_type": "alpha"'))
    assert.ok(source.includes('#clip_ratio'))
  }
}
const imported = '\ufeff{\r\n\t"namespace": "legacy", // retained\r\n\t"card": { "type":"panel", "$width|default":30, "controls": [\r\n'
  + '\t\t{ "art": {"type":"image", "texture":"textures/ui/banner","size":[30, "50%"], "uv":[1, 3], "custom":true}},\r\n'
  + '\t\t{"title@common.label": { "text":"Hello", "offset": [1, 8], "bindings":[{"binding_name":"#value"}]}},\r\n'
  + '\t\t{ "factory": {"factory":{"name":"native_factory","control_ids":{"a":"@legacy.card"}}}},\r\n'
  + '\t]},\r\n\t"anim":{"anim_type":"wait","duration":2},\r\n}\r\n'
const doc = J.parse(imported,path)
assert.equal(check(J.generate(doc)).source, imported)
assert.equal(doc.items.length, 4)
const image = doc.items.find(i => i.type === 'image')
const title = doc.items.find(i => i.ref === 'common.label')
assert.ok(title && image)
assert.equal(image.h, '50%')
title.text='Updated'
image.texture='textures/ui/replaced'
const updated = check(J.generate(JSON.parse(JSON.stringify(doc))))
assert.equal(updated.source, imported.replace('"Hello"', '"Updated"').replace('/banner"', '/replaced"'))
assert.deepEqual(Object.keys(updated.files), [path])
image.w=46
image.locked=true
image.hidden=true
title.x = 23
assert.equal(check(J.generate(doc)).source, updated.source.replace('30, "50%"','46, "50%"').replace('[1, 8]','[23, 8]'))
doc.items.push({id:'extra',name:'extra',type:'label',text:'New',parent:doc.items[0].id,x:5,y:10,w:24,h:12})
const more = check(J.generate(doc)).source
assert.ok(more.includes('// retained'))
assert.equal(J.parse(more,path).items.length,5)
assert.equal(J.parse(more,path).items[1].extra.custom,true)
doc.items = doc.items.filter(x => x !== title)
assert.equal(J.parse(check(J.generate(doc)).source,path).items.length,4)
const ordered = J.parse(imported,path)
ordered.items.splice(1,0,ordered.items.splice(2,1)[0])
const sorted = check(J.generate(ordered)).source
assert.equal(J.parse(sorted,path).items[1].name,'title')
assert.ok(sorted.includes('native_factory'))
assert.throws(()=>J.parse('{"namespace":"a", "test": {' ,path))
assert.throws(()=>J.parse('{"namespace":"x","namespace":"y"}',path))
const inherited = J.parse('{"namespace":"a","copy@b.c": {"$t":"Set"}}',path,{files:{'RP/ui/b.json':'{"namespace":"b","c":{"type":"label","text":"$t","size":[50,20]}}'}})
assert.equal(inherited.items[0].type, 'label')
assert.equal(inherited.items[0].text, 'Set')
const overlay = J.preset('hud','demo')
const existing = {[defs]:'{\n "ui_defs": ["ui/old.json" /* keep */]\n}',[hud]:'{"namespace":"hud","root_panel":{"modifications":[{"array_name":"controls","operation":"insert_back","value":[{"old@abc.main":{}}]}]}}'}
const mod = check(J.generate(overlay,{files:existing}))
assert.ok(mod.files[defs].includes('/* keep */'))
assert.equal(JSON.parse(mod.files[hud]).root_panel.modifications.length,2)
assert.ok(mod.files[hud].includes('old@abc.main'))
for (const invalid of ['../bad.json','RP/ui/../x.json','RP/ui/x:y.json','C:/root.json','RP/ui/_ui_defs.json']) {
  const result = J.generate({...overlay,path:invalid})
  assert.ok(result.issues.some(i => i.severity === 'error'),invalid)
  assert.deepEqual(Object.keys(result.files),[])
}
for (const bad of [{[defs]:'{'},{[hud]:'{"namespace":"other"}'},{[hud]:'{"namespace":"hud","root_panel":{"modifications":3}}'}]) {
  const result = J.generate(overlay,{files:bad})
  assert.ok(result.issues.some(i => i.severity === 'error'))
  assert.deepEqual(Object.keys(result.files),[])
}
const badTree = J.preset('energy', 'cyclic')
badTree.items[0].parent=badTree.items.at(-1).id
assert.ok(J.validate(badTree).some(i => i.severity === 'error'))
assert.deepEqual(Object.keys(J.generate(badTree).files), [])
const anim = J.preset('hud', 'demo')
anim.globals = {$shared_text:'New title'}
anim.items[0].animation = {type:'offset', delay:0.1, duration:0.5, easing:'in_out_cubic', repeat:2, frames:[
  {from:[0,0],to:[3,5]}, {from:[3,5],to:[0,0]}
]}
const gem = anim.items.find(n=>n.id==='gem')
gem.animation = {type:'flip_book', initialUV:[2,4], frameCount:3, frameStep:8, fps:12, reversible:true}
gem.uvSize = [8,8]
const globals = 'RP/ui/_global_variables.json'
const animated = check(J.generate(anim,{files:{[globals]:'{"$existing": true // keep\n}'}}))
assert.match(animated.files[globals], /"\$shared_text"/)
assert.match(animated.files[globals], /"\$existing": true, \/\/ keep/)
const parsed = J.parse(animated.source,path,{files:animated.files})
assert.equal(parsed.items[0].animation.delay,0.1)
assert.equal(parsed.items[0].animation.frames.length,4)
assert.deepEqual(parsed.items.find(n=>n.name==='gem').animation,gem.animation)
assert.equal(check(J.generate(parsed,{files:animated.files})).source,animated.source)
parsed.items[0].animation.frames[0].to = [7,9]
const changed = check(J.generate(parsed,{files:animated.files}))
assert.deepEqual(J.parse(changed.source,path).items[0].animation.frames[0].to,[7,9])
assert.ok(Object.keys(JSON.parse(changed.source)).length>Object.keys(JSON.parse(animated.source)).length)
gem.animation.frameCount = 0
assert.equal(J.generate(anim).issues.some(x=>x.code==='animation' && x.severity==='error'), true)
const loop = J.parse('{"namespace":"demo",\n"a":{"type":"label"},\n"b":{"type":"label"}}', path)
for (const item of loop.items) item.bindings = [{
  binding_type:'view', source_control_name:item.name==='a'?'b':'a',
  source_property_name:'#text',target_property_name:'#text'
}]
assert.equal(J.validate(loop).find(x=>x.code==='binding-cycle').line,2)
assert.deepEqual(J.generate(loop).files,{})
const label = {type:'label',text:'Original'}
Object.assign(label,J.bind(label,'#level_number'))
assert.equal(label.text,'#level_number')
Object.assign(label,J.bind(label,'#hud_title_text_string'))
assert.equal(label.text,'#text')
assert.equal(label.bindings[0].binding_name_override,'#text')
Object.assign(label,J.bind(label,'#show_survival_ui'))
assert.equal(label.bindings.length,2)
assert.equal(J.bind(label,'#show_survival_ui').bindings.length,2)
assert.throws(()=>J.bind(label,'#exp_progress'))
assert.equal(J.bind({type:'image'},'#exp_progress').extra.clip_direction,'left')
assert.ok(!J.bindingOptions('panel').some(x=>x[1]==='#text'))
require('../app/assets/ui-strings.js')
const localize = globalThis.SBUIStrings
for(const lang of ['en','es','pt','fr','de','ru','zh','zh-TW','ja','ko','nl']) {
  const starter = J.preset('hud','demo',lang)
  assert.equal(starter.items.find(n=>n.id==='caption').text, localize('Experience',lang))
  assert.equal(starter.items.find(n=>n.id==='level').text,'#level_number')
  assert.equal(localize('#level_number',lang),'#level_number')
  assert.notEqual(localize('stack_panel',lang),'stack_panel')
  if(lang!=='en') assert.notEqual(localize('Create new interface',lang),'Create new interface')
  check(J.generate(starter))
}
assert.equal(localize('Expected a comma (5:21)','es'),'Falta una coma (5:21)')
assert.equal(localize('Duplicate property x (4:3)','es'),'Propiedad duplicada x (4:3)')
assert.equal(localize('  Add binding','es'),'  Añadir vínculo')
console.log('JSON UI presets, JSONC round trips, inheritance, localized edits, animations, bindings, registration and failure guards passed.')
