// Offline regression matrix. Also runnable against assets extracted from either build.
'use strict'
const assert = require('node:assert/strict')
const {resolve} = require('node:path')
const {createHash} = require('node:crypto')
const dir = resolve(process.argv[2] || 'app/assets')
for (const script of ['bedrock-rules','blocks','entity','creation-files','flow-engine','flow-model'])
  require(resolve(dir,script+'.js'))
const {inspect,context,timerRange,tagsFor,contract} = SuperiorBedrock
const formats = ['1.21.90','1.21.130','1.26.0','1.26.10','1.26.19','1.26.20','1.26.30',
  '1.26.40','1.26.49','1.26.50','1.26.59','1.26.60','1.26.70','1.26.71','1.27.0','2.0.0']
const output = createHash('sha256')
const probe = (kind,components,format_version=contract.stable) =>
  ({format_version,['minecraft:'+kind]:{components}})
const block = (obj,fmt) => probe('block',obj,fmt)
const entity = (obj,fmt) => probe('entity',obj,fmt)
const issues = (doc,options) => {
  const before = JSON.stringify(doc)
  const items = inspect(doc,options)
  assert.equal(JSON.stringify(doc),before)
  for (const issue of items) {
    assert(issue.message && issue.cause && issue.consequence && issue.solution && issue.url.startsWith('https:'))
    if (issue.fix) assert.deepEqual(issue.path,issue.fix.path)
  }
  output.update(JSON.stringify([doc,items]))
  return items
}
const error = list => list.filter(i=>i.severity==='error')
const tags = ['dr:wood','minecraft:crop']
const timer = 'minecraft:timer'
for (const fmt of formats) {
  const modernBlock = formats.indexOf(fmt)>=formats.indexOf('1.26.20')
  const modernEntity = formats.indexOf(fmt)>=formats.indexOf('1.26.50')
  const future = formats.indexOf(fmt)>formats.indexOf('1.26.70')
  const parsed = context({format_version:fmt},{target:'1.26.0',minEngine:[1,21,130]})
  assert.equal(parsed.blockTags,modernBlock)
  assert.equal(parsed.timer,modernEntity)
  assert.equal(parsed.provisional,future)
  const source = {'minecraft:tags':{tags}}
  const permutation = {format_version:fmt,'minecraft:block':{permutations:[{condition:'true',components:source}]}}
  if (modernBlock) {
    for (const doc of [block(source,fmt),permutation]) {
      const item = issues(doc).find(i=>i.code==='block.tags.shape')
      assert(item,fmt)
      if (doc===permutation) assert.deepEqual(item.path,['minecraft:block','permutations',0,'components','minecraft:tags'])
      if (future) assert(!item.fix && item.severity==='compatibility')
      else assert.deepEqual(item.fix.value,tags)
    }
    assert(!error(issues(block({'minecraft:tags':tagsFor('block',tags,fmt)},fmt))).length)
  } else {
    assert.throws(()=>tagsFor('block',tags,fmt))
    assert.deepEqual(issues(block({'tag:dr:wood':{}},fmt)),[])
  }
  for (const kind of ['item','biome']) {
    assert.deepEqual(tagsFor(kind,tags,fmt),{tags})
    assert(!error(issues(probe(kind,source,fmt))).length)
  }
  assert.deepEqual(timerRange(2,5,fmt),modernEntity?{min:2,max:5}:[2,5])
  const opts = {[timer]:{time:[2,5],randomInterval:true,looping:false,time_down_event:{event:'dr:done'}}}
  const group = {format_version:fmt,'minecraft:entity':{component_groups:{'dr:clock':opts}}}
  for (const doc of [entity(opts,fmt),group]) {
    const hit = issues(doc).find(i=>i.code==='timer.time')
    assert.equal(!!hit,modernEntity)
    if (!modernEntity) continue
    if (doc===group) assert.deepEqual(hit.path,['minecraft:entity','component_groups','dr:clock',timer,'time'])
    if (!future) assert.deepEqual(hit.fix.value,{min:2,max:5})
    else assert(!hit.fix)
  }
  for (const options of [{time:5},{time:timerRange(2,5,fmt)},{random_time_choices:[{value:1,weight:2},{value:2}]}])
    assert(!error(issues(entity({[timer]:options},fmt))).length)
}
assert.throws(()=>timerRange(5,2,contract.stable))
assert.throws(()=>tagsFor('block',['wood'],contract.stable))
assert.equal(context({}, {minEngine:[1,26,20]}).version,'1.26.20')
assert.equal(context({format_version:'1.26.10'}, {target:'1.26.70'}).version,'1.26.10')
assert.equal(issues(entity({[timer]:{time:[1,2]}},'1.26.40'),{formatVersion:'1.26.50'})[0].code,'timer.time')
assert(!issues(entity({[timer]:{time:[2,5]}},'invalid'),{target:contract.stable})[0].fix)
for(const t of [{time:[2,3,4]},{time:[2,'3']},{time:[5,2]},{time:{min:1}},{randomInterval:0},
   {time:[2,5],random_time_choices:[{value:1}]},{random_time_choices:[{weight:2.5}]}]) {
  const found = issues(entity({[timer]:t}))
  assert(error(found).length && !found.some(x=>x.fix))
}
assert.deepEqual(issues(entity({events:{[timer]:{time:[2,5]}}})),[])
assert.deepEqual(issues({format_version:'1.26.70','minecraft:entity':{events:{[timer]:{time:[2,5]}}}}),[])
for (const v of [{tags,extra:true},{tags:['wood']},['wood'],null,3]) {
  const hit = issues(block({'minecraft:tags':v}))
  assert(hit.length && !hit.some(x=>x.fix))
}
const extra = entity({
  'minecraft:attack':{damage:[3,4]},
  'minecraft:healable':{items:['minecraft:apple',{effects:{name:'haste'}}]},
  'minecraft:economy_trade_table':{cured_discount:[-5,-20]},
  'minecraft:shareables':{items:{}},
  'minecraft:buoyant':{movement_type:'unknown',liquid_blocks:['']},
  'minecraft:transformation':{delay:3,transformation_sound:'dr:test'}
})
assert.equal(error(issues(extra)).length,9)
assert.equal(error(issues(extra,{formatVersion:'1.26.59'})).length,0)
assert.equal(issues(entity({'minecraft:transformation':{delay:{block_radius:-1,block_chance:1.1}}})).length,2)
assert.equal(issues(block({'minecraft:connection_rule':{enabled_directions:'north'}}))[0].fix.value[0],'north')
assert.equal(issues(block({'minecraft:collision_box':[{min:[0,0,0],max:[16,24,16]}]})).length,0)
assert.equal(issues(block({'minecraft:collision_box':[{origin:[0,0,0],size:[2,2,2]}]}))[0].severity,'deprecated')
assert.equal(issues(block({'minecraft:collision_box':[{max:[16,25,16]}]}))[0].severity,'error')
const exp = block({'minecraft:jukebox_playlist_source':{}})
assert.equal(issues(exp,{experiments:{}})[0].severity,'compatibility')
assert.equal(issues(exp,{experiments:{upcomingCreatorFeatures:true}}).length,0)
const bad = block({'minecraft:tags':{tags}})
const en = issues(bad)[0]
globalThis.BridgeLocale = {code:'es'}
const es = issues(bad)[0]
assert.notEqual(es.message,en.message)
assert.deepEqual(es.fix,en.fix)
delete globalThis.BridgeLocale

async function templates() {
  const project = {projectPath:'test',config:{getAvailablePacks:()=>({behaviorPack:'test/BP',resourcePack:'test/RP'}),
    get:()=>({targetVersion:'1.26.70'})},
    fileSystem:{directoryExists:async()=>false,fileExists:async()=>false,readJSON:async()=>({format_version:2})}}
  const seeds = {block:{texture:'amethyst_block',light:2,seconds:1},item:{texture:'amethyst_shard',stack:16,shiny:false},
    entity:{texture:'amethyst_block',health:10,speed:0.2}}
  for(const [kind,options] of Object.entries(seeds)) {
    const opts={slug:'sample',namespace:'dr',name:'Sample',...options}
    const result=await CreationFiles.plan(project,kind,opts)
    const doc=JSON.parse(result.ops.find(op=>op.path===result.mainPath).after)
    assert(!error(issues(doc)).length)
    assert.equal(doc.format_version,kind==='entity'?'1.21.0':'1.21.90')
  }
  const build=BedrockBasics.block.build
  try {
    BedrockBasics.block.build=()=>bad
    await assert.rejects(CreationFiles.plan(project,'block',{slug:'sample',namespace:'dr',name:'Sample'}),/minecraft:tags/)
  } finally { BedrockBasics.block.build=build }
  for(const name of ['welcome','gift','power','sparks']) {
    const model=FlowModel.template(name)
    const code=MobileFlowEngine.build(model)
    assert(code.includes('.subscribe('))
    output.update(code)
  }
}
templates().then(()=>console.log('Bedrock diagnostics, generation and templates passed',formats.length,'formats',output.digest('hex')))
  .catch(e=>{console.error(e);process.exitCode=1})
