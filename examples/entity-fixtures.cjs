// Build test fixtures only. Never open a personal installation, pack or world.
'use strict'
const fs = require('node:fs')
const path = require('node:path')
const {randomUUID} = require('node:crypto')
const root = path.resolve(__dirname, '..')
for (const file of ['entity', 'bedrock-rules', 'entity-rules']) {
  require(path.join(root, 'app/assets', file + '.js'))
}
const {templates, build, defaults} = SuperiorEntityRules
const versions = ['1.20.80', '1.21.0', '1.21.80', '1.21.130', '1.26.0', '1.26.30', '1.26.70']
const variants = [
  ['social', 'companion', {breed:true, interact:true, scale:1.25, fireproof:true, feedItem:'minecraft:wheat'}],
  ['combat', 'hostile', {attackMobs:true, attackFamilies:'cow, sheep, cow', flee:true,
                         fleeFamilies:'wolf', attackSpeed:0.7, detection:32, damage:8}],
  ['trail', 'peaceful', {tempt:true, followMob:true, followFamily:'cow, sheep', followType:'minecraft:cow'}],
  ['guard', 'peaceful', {fireproof:true, invulnerable:true, pushable:false, pushableByBlock:false, persistent:true, resistance:1}]
]
const uuid = randomUUID()
const version = [1,0,0]
fs.mkdirSync(path.join(root,'build'), {recursive:true})
const out = fs.mkdtempSync(path.join(root,'build','entity-fixtures-'))
const pack = path.join(out, 'TemplateChecks')
fs.mkdirSync(path.join(pack, 'entities'), {recursive:true})
function json(name, data) {
  fs.writeFileSync(path.join(out,name), JSON.stringify(data,null,2)+'\n', {flag:'wx'})
}
json('TemplateChecks/manifest.json', {
  format_version:2,
  header:{name:'SB18 QA', description:'Temporary behavior pack', min_engine_version:[1,26,70], uuid, version},
  modules:[{type:'data', uuid:randomUUID(), version}]
})
json('world_behavior_packs.json', [{pack_id:uuid,version}])
const commands = ['gamerule domobspawning false', 'tickingarea add circle 0 110 0 1 sb18 true', 'fill -5 110 -5 5 110 5 stone']
let i = 0
for (const target of versions) {
  const additional = variants.map(([id,kind,options]) => ({id,model:{...defaults(kind),...options}}))
  for (const {id,model} of [...templates,...additional]) {
    if (id === 'trail' && ['1.20.80','1.21.0'].includes(target)) {
      model.followType = ''
      model.followFamily = ''
    }
    const slug = id + '_' + target.replaceAll('.','_')
    const identifier = 'qa18:' + slug
    json('TemplateChecks/entities/' + slug + '.json', build(model || defaults(id),identifier,target))
    commands.push(`summon ${identifier} ${i%9-4} 111 ${Math.floor(i/9)%5}`)
    i++
  }
}
if (i !== 91) throw Error('Review the server coverage before using these fixtures')
fs.writeFileSync(path.join(out,'commands.txt'), commands.join('\n')+'\n', {flag:'wx'})
console.log(out)
