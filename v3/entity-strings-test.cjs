// Superior Bridge · GPL-3.0
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const assets=path.resolve(process.argv[2]||path.join(__dirname,'../app/assets'));
const source=fs.readFileSync(path.join(assets,'entity-strings.js'),'utf8');
const languages=['en','es','pt','fr','de','ru','zh','zh-TW','ja','ko','nl'];
const rows=source.match(/const catalog=\x60([\s\S]*?)\x60;/)[1].trim().split(/\r?\n/);
const labels=new Set();
globalThis.SuperiorBedrock={translate:(en,es)=>'fallback '+en+' / '+es};
require(path.join(assets,'entity-strings.js'));
require(path.join(assets,'entity-rules.js'));
for(const row of rows){
 const cells=row.split('|'),id=cells[0];
 assert.equal(cells.length,languages.length,id);
 assert.ok(!labels.has(id),'Duplicate label '+id);labels.add(id);
 for(const [i,code] of languages.entries()){
  const text=cells[i];
  assert.ok(text&&text===text.trim()&&!text.includes('\uFFFD'),id+' '+code);
  globalThis.BridgeLocale={code};
  assert.equal(SBEntityText(id,cells[1]),text,id+' '+code);
  if(id.includes('/summon'))assert.ok(text.includes('/summon'));
 }
}
for(const {label,description} of SuperiorEntityRules.templates){
 assert.ok(labels.has(label[0]),label[0]);
 assert.ok(labels.has(description[0]),description[0]);
}
for(const field of SuperiorEntityRules.fields)assert.ok(labels.has(field.label[0]),field.label[0]);
// Check the labels in the modules actually extracted by the package tests.
// English and Spanish are passed inline. The catalog supplies nine more locales.
for(const file of ['animation-editor.js','animation-timeline.js','entity-clips.js']){
 const script=fs.readFileSync(path.join(assets,file),'utf8');
 const pairs=[...script.matchAll(/\b(?:t|text|error)\(\s*'([^'\n]+)'\s*,\s*'([^'\n]+)'/g)];
 assert.ok(pairs.length,file+' has no bilingual labels');
 for(const [,en,es] of pairs){
  assert.ok(labels.has(en.trim()),file+' missing '+en);
  globalThis.BridgeLocale={code:'es'};
  assert.equal(SBEntityText(en,es),es);
 }
}
for(const name of ['Create an entity','Review & save','Main texture','Add variant','Scene settings',
 'Create animation','Copy a clip','Make it look around','Source clip','Empty animation','Project clips & presets',
 'Choose a model with bones in Model first.','The editor shows key times in seconds. The custom clock runs in Minecraft.',
 'Save files','Files & components','Animation time in seconds','Entity saved','Import geometry','All files',
 'Missing bones','Choose a match','Selection cancelled.','Import limit'])assert.ok(labels.has(name),name);
globalThis.BridgeLocale={code:'es'};
assert.equal(SBEntityText('Attack','Atacar'),'Atacar');
assert.equal(SBEntityText('Attack','Ataque'),'Ataque');
globalThis.BridgeLocale={code:'pt'};
assert.equal(SBEntityText(' bones',' huesos'),' ossos');
assert.equal(SBEntityText('Unknown','Desconocido'),'fallback Unknown / Desconocido');
globalThis.BridgeLocale={code:'zh-TW'};
assert.equal(SBEntityText('Create an entity','Crear una entidad'),'建立實體');
delete globalThis.BridgeLocale;
assert.equal(SBEntityText('Save files','Guardar archivos'),'Save files');
console.log('Entity Designer vocabulary passed for '+rows.length+' entries in '+languages.length+' languages');
