// IMe · GPL-3.0. Test file planning with a deterministic stand-in for canvas.
const assert = require('node:assert/strict');
require('../app/assets/blocks.js');
require('../app/assets/art-files.js');

globalThis.MobileArt = {
  validate(o) { if (!Number.isInteger(o.art) || o.art < 1 || o.art > 255) throw Error('Dibujo inválido'); },
  png(o) { return Uint8Array.of(137, 80, 78, 71, o.art); }
};
const paths = {RP: 'Otros/Recursos'};
const base = {slug:'gema', namespace:'luna', name:'Gema', art:42, stack:64, shiny:false, light:7, seconds:1.5};
async function read(fs, path, binary = false) {
  assert.equal(binary, path.endsWith('.png'));
  return fs.get(path) ?? null;
}
async function plan(kind, fileSystem, o, old) {
  const ops = [];
  await ArtFiles.plan({pr:{fileSystem}, kind, o, old, ops, paths, read});
  return ops;
}
function commit(fs, ops, backwards = false) {
  for (const {path, before, after} of backwards ? ops.slice().reverse() : ops) {
    assert.deepEqual(fs.get(path) ?? null, backwards ? after : before);
    const value = backwards ? before : after;
    if (value === null) fs.delete(path);
    else fs.set(path, value);
  }
}
function atlasKey(kind, options) {
  const data = BedrockBasics[kind].build({...options, id:options.namespace+':'+options.slug});
  assert.equal(ArtFiles.apply(kind, options, data), data);
  const c = data['minecraft:'+kind].components;
  if (kind === 'item') return c['minecraft:icon'].textures.default;
  assert.equal(c['minecraft:material_instances']['*'].render_method, 'opaque');
  return c['minecraft:material_instances']['*'].texture;
}

async function check(kind) {
  const o = {...base, texture: BedrockBasics[kind].textures[0].id};
  const vanilla = {...o, art:undefined};
  const key = atlasKey(kind, o);
  assert.equal(atlasKey(kind, vanilla), o.texture);
  assert.notEqual(key, atlasKey(kind, {...o, namespace:'lun', slug:'a_gema'}));
  assert.notEqual(atlasKey(kind, {...o, namespace:'a_b', slug:'c'}), atlasKey(kind, {...o, namespace:'a', slug:'b_c'}));
  assert.throws(()=>atlasKey(kind, {...o, art:256}));
  await assert.rejects(plan(kind,new Map(),{...o,slug:'../archivo'}),/identificador/);
  await assert.rejects(ArtFiles.plan({kind, o, paths:{RP:null}}),/recursos/);
  const fs = new Map();
  assert.deepEqual(await plan(kind,fs,vanilla), []);
  const atlas = paths.RP + '/textures/' + (kind === 'block' ? 'terrain' : 'item') + '_texture.json';
  const target = 'textures/' + kind + 's/' + key;
  const png = paths.RP + '/' + target + '.png';
  const first = await plan(kind, fs, o);
  assert.equal(first.length, 2);
  assert.equal(fs.size, 0);
  commit(fs, first);
  const built = JSON.parse(fs.get(atlas));
  assert.equal(built.resource_pack_name, o.namespace);
  assert.equal(built.texture_name, kind === 'block' ? 'atlas.terrain' : 'atlas.items');
  assert.deepEqual(built.texture_data, {[key]:{textures:target}});
  if (kind === 'block') {
    assert.equal(built.padding, 8);
    assert.equal(built.num_mip_levels, 4);
  }
  assert.deepEqual(fs.get(png),MobileArt.png(o));
  assert.deepEqual(await plan(kind, fs, o, o), []);
  await assert.rejects(plan(kind, fs, o), /Ya hay/);
  await assert.rejects(plan(kind, fs, {...o,slug:'otra'},o), /identificador/);
  const edit = await plan(kind, fs, {...o,art:21}, o);
  assert.equal(edit.length,1);
  assert.equal(edit[0].path,png);
  commit(fs,edit);
  assert.deepEqual(fs.get(png),MobileArt.png({art:21}));
  commit(fs,edit,true);
  assert.deepEqual(fs.get(png),MobileArt.png(o));
  if (kind === 'block') {
    const ops = [];
    const pr = {fileSystem:fs};
    const roots = {...paths, BP:'BP'};
    fs.readFilesFromDir = async () => [{name:'neighbor.json',path:'BP/blocks/neighbor.json'}];
    fs.set('BP/blocks/neighbor.json', JSON.stringify({texture:key}));
    await ArtFiles.plan({pr,kind,o:vanilla,old:o,ops,paths:roots,read});
    assert.deepEqual(ops, [], 'preserve a drawing used by another block');
    fs.delete('BP/blocks/neighbor.json');
    fs.readFilesFromDir = async () => [];
    await ArtFiles.plan({pr,kind,o:{...vanilla,visual:{faces:{up:{texture:key}}}},old:o,ops,paths:roots,read});
    assert.deepEqual(ops, [], 'preserve an explicit face texture');
  }
  const reset = await plan(kind, fs, vanilla, o);
  commit(fs,reset);
  assert.equal(fs.has(png), false);
  assert.deepEqual(JSON.parse(fs.get(atlas)).texture_data,{});
  commit(fs,reset,true);
  assert.deepEqual(JSON.parse(fs.get(atlas)),built);
  commit(fs,first,true);
  assert.equal(fs.size,0);
  assert.deepEqual(await plan(kind,fs,o,vanilla),first);

  // Preserve numbers and escaped names in hand-edited, unrelated atlas entries.
  const original = '\uFEFF{\r\n  "keep": 999999999999999999, "text":"{[,]", "texture_data":{"a":{"textures":["alias",{"path":"other"}]},"b,]}":{}}\r\n}';
  const parse = x => JSON.parse(x.replace(/^\uFEFF/, ''));
  fs.set(atlas,original);
  commit(fs,await plan(kind,fs,o));
  assert.ok(fs.get(atlas).includes('999999999999999999'));
  const other = {...o,slug:'otra'};
  commit(fs,await plan(kind,fs,other));
  commit(fs,await plan(kind,fs,vanilla,o));
  assert.equal(parse(fs.get(atlas)).texture_data[key], undefined);
  assert.ok(parse(fs.get(atlas)).texture_data[atlasKey(kind,other)]);
  commit(fs,await plan(kind,fs,{...other,art:null},other));
  assert.equal(fs.get(atlas),original);

  for (const raw of ['{','null','{"texture_data":[]}', '{"texture_name":"wrong","texture_data":{}}',
    '{"texture_data":{},"texture_data":{}}', '{"texture_data":{"a":{},"a":{}}}',
    '{"texture_data":{/* protect this note */}}']) {
    fs.set(atlas,raw);
    await assert.rejects(plan(kind,fs,o),/sin riesgo/);
    assert.equal(fs.get(atlas),raw);
  }
  fs.clear();
  fs.set(png, Uint8Array.of(1,2,3));
  await assert.rejects(plan(kind,fs,o),/Ya hay/);
  fs.set(atlas,JSON.stringify(built));
  await assert.rejects(plan(kind,fs,vanilla,o), /cambió/);
  fs.set(png,MobileArt.png(o));
  built.texture_data.alias = {textures:[target+'.png']};
  fs.set(atlas,JSON.stringify(built));
  await assert.rejects(plan(kind,fs,vanilla,o),/Otra textura/);
  delete built.texture_data.alias;
  built.texture_data[key].extra = true;
  fs.set(atlas,JSON.stringify(built));
  await assert.rejects(plan(kind,fs,vanilla,o),/cambió/);
  delete built.texture_data[key].extra;
  built.texture_data[key].textures = 'textures/other';
  fs.set(atlas,JSON.stringify(built));
  await assert.rejects(plan(kind,fs,o,o),/cambió/);
}

Promise.all(['block','item'].map(check)).then(() => {
  console.log('Block and item atlas creation, edits, rollback, export paths and conflicts passed');
}).catch(e=>{ console.error(e); process.exitCode=1; });
