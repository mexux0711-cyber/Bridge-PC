// Bridge Mobile · IMe · GPL-3.0
// Bedrock uses atlas keys in the BP and extensionless texture paths in the RP.
(() => {
  'use strict';
const tr=globalThis.BridgeLocale?.text||(s=>s);
  const object = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const own = (obj, k) => Object.prototype.hasOwnProperty.call(obj, k);
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);

  function descriptor(kind, o) {
    const block = kind === 'block';
    if ((!block && kind !== 'item') || ![o.namespace, o.slug].every(
      s => typeof s === 'string' && /^[a-z][a-z0-9_]{0,47}$/.test(s)
    )) throw Error(tr('Revisa el identificador antes de guardar tu dibujo.'));
    // Prefixing the namespace length distinguishes a_b:c from a:b_c.
    const key = 'bm_' + (block ? 'b_' : 'i_') + o.namespace.length + '_' + o.namespace + '_' + o.slug;
    return {
      key,
      file: block ? 'terrain_texture.json' : 'item_texture.json',
      atlas: block ? 'atlas.terrain' : 'atlas.items',
      texture: 'textures/' + (block ? 'blocks/' : 'items/') + key
    };
  }

  function apply(kind, o, raw) {
    if (!o.art) return raw;
    const {key} = descriptor(kind, o);
    MobileArt.validate(o, kind);
    const c = raw['minecraft:' + kind].components;
    if (kind === 'block') {
      for (const [face,material] of Object.entries(c['minecraft:material_instances']))
        if(face==='*'||!o.visual?.faces?.[face]?.texture)material.texture=key;
    }
    else c['minecraft:icon'].textures.default = key;
    return raw;
  }

  // JSON.parse validates the file. Locate direct members separately so that
  // adding or removing our key never reserializes unrelated values or comments.
  function members(text, from) {
    const tokens = /"(?:[^"\\]|\\.)*"|[{}\[\],]/g;
    tokens.lastIndex = from;
    const keys = new Map();
    let depth = 0, first = 0, sep = -1, member = null, m;
    while ((m = tokens.exec(text))) {
      const token = m[0];
      if (token === '{' || token === '[') {
        if (++depth === 1) first = tokens.lastIndex;
      } else if (token === '}' || token === ']') {
        if (--depth === 0) {
          if (member) member.end = m.index;
          return {keys, first};
        }
      } else if (depth === 1 && token === ',') {
        member.end = m.index;
        member = null;
        sep = m.index;
      } else if (depth === 1 && !member) {
        const name = JSON.parse(token);
        if (keys.has(name)) throw Error(tr('Clave repetida'));
        member = {start: m.index, value: text.indexOf(':', tokens.lastIndex) + 1, sep};
        keys.set(name, member);
      }
    }
    throw Error(tr('Falta el final'));
  }

  function loadAtlas(before, spec) {
    if (before === null) return {data: {}, layout: null};
    try {
      const atlas = JSON.parse(before.replace(/^\uFEFF/, ''));
      if (!object(atlas) || !object(atlas.texture_data) ||
          (own(atlas, 'texture_name') && atlas.texture_name !== spec.atlas)) throw Error();
      const root = members(before, 0);
      const layout = members(before, root.keys.get('texture_data').value);
      return {data: atlas.texture_data, layout};
    } catch {
      throw Error(tr('No puedo actualizar ') + spec.file + tr(' sin riesgo de perder datos. Conserva el archivo y elige una apariencia del juego.'));
    }
  }

  function add(before, layout, spec, namespace) {
    const entry = {textures: spec.texture};
    if (!layout) {
      const atlas = {resource_pack_name: namespace, texture_name: spec.atlas};
      if (spec.atlas === 'atlas.terrain') Object.assign(atlas, {padding: 8, num_mip_levels: 4});
      atlas.texture_data = {[spec.key]: entry};
      return JSON.stringify(atlas, null, 2) + '\n';
    }
    const newline = before.includes('\r\n') ? '\r\n' : '\n';
    const fragment = JSON.stringify(spec.key) + ': ' + JSON.stringify(entry);
    return before.slice(0, layout.first) + newline + '    ' + fragment +
      (layout.keys.size ? ',' : newline + '  ') + before.slice(layout.first);
  }

  function remove(before, layout, key) {
    const entry = layout.keys.get(key);
    const start = entry.sep < 0 ? layout.first : entry.sep;
    const end = entry.end + (entry.sep < 0 && layout.keys.size > 1 ? 1 : 0);
    return before.slice(0, start) + before.slice(end);
  }

  function references(value, path) {
    const todo = [value];
    while (todo.length) {
      const v = todo.pop();
      if (typeof v === 'string' && v.replace(/\\/g, '/').replace(/\.png$/i, '').toLowerCase() === path) return true;
      if (v && typeof v === 'object') for (const item of Object.values(v)) todo.push(item);
    }
    return false;
  }

  // Two WebView versions can encode the same 16×16 image differently.
  // Check the PNG signature and dimensions before asking the browser to decode.
  async function pixels(bytes) {
    const header = [137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,16,0,0,0,16];
    if (!header.every((v, i) => bytes[i] === v)) throw Error();
    const bitmap = await createImageBitmap(new Blob([bytes], {type: 'image/png'}));
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 16;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(bitmap, 0, 0);
      return ctx.getImageData(0, 0, 16, 16).data;
    } finally {
      bitmap.close();
    }
  }
  async function matches(bytes, expected) {
    if (!bytes) return false;
    if (same(bytes, expected)) return true;
    try { return same(await pixels(bytes), await pixels(expected)); }
    catch { return false; }
  }

  // A drawing can be selected by another block or by one of this
  // block's faces. Keep it on disk if usage is uncertain.
  async function stillUsed(fs, paths, spec, o, ops, read) {
    if (JSON.stringify(o).includes(spec.key)) return true;
    if (!paths.BP) return false;
    try {
      const files = await fs.readFilesFromDir(paths.BP + '/blocks');
      if (files.length > 4096) return true;
      const pending = new Map(ops.map(op => [op.path, op.after]));
      const candidates = files.filter(f => /\.jsonc?$/i.test(f.name)).map(f => f.path);
      candidates.push(paths.RP + '/blocks.json');
      for (const path of candidates) {
        const text = pending.has(path) ? pending.get(path) : await read(fs, path);
        if (text && (text.includes(spec.key) || /\\u[0-9a-f]{4}/i.test(text))) return true;
      }
      return false;
    } catch { return true; }
  }

  async function plan({pr, kind, o, old, ops, paths, read}) {
    if (!o.art && !old?.art) return;
    if (!paths.RP) throw Error(tr('Para guardar un dibujo necesitas un paquete de recursos. Inicio rápido incluye uno.'));
    const spec = descriptor(kind, o);
    if (old && descriptor(kind, old).key !== spec.key) throw Error(tr('Conserva el identificador de la creación original.'));
    const path = paths.RP + '/textures/' + spec.file;
    const image = paths.RP + '/' + spec.texture + '.png';
    const before = await read(pr.fileSystem, path);
    const bytes = await read(pr.fileSystem, image, true);
    const {layout, data} = loadAtlas(before, spec);
    const entry = data[spec.key];
    let after = before;
    for (const [key, other] of Object.entries(data)) {
      if (key !== spec.key && (key.toLowerCase() === spec.key || references(other, spec.texture)))
        throw Error(tr('Otra textura usa esa ruta. Elige otro nombre o duplica la creación.'));
    }
    if (old?.art) {
      MobileArt.validate(old, kind);
      if (!object(entry) || Object.keys(entry).length !== 1 || entry.textures !== spec.texture ||
          !(await matches(bytes, MobileArt.png(old, kind))))
        throw Error(tr('El dibujo cambió fuera del taller. Para protegerlo, duplica la creación con otro nombre.'));
      if (!o.art) {
        if (kind === 'block' && await stillUsed(pr.fileSystem, paths, spec, o, ops, read)) return;
        after = remove(before, layout, spec.key);
      }
    } else {
      if (own(data, spec.key) || bytes !== null)
        throw Error(tr('Ya hay una textura con ese nombre. Elige otro nombre o duplica la creación.'));
      after = add(before, layout, spec, o.namespace);
    }
    if (o.art) MobileArt.validate(o, kind);
    const png = o.art ? MobileArt.png(o, kind) : null;
    if (after !== before) ops.push({path, before, after});
    if (!png || !(await matches(bytes, png))) ops.push({path: image, before: bytes, after: png});
  }
  // Share the atlas transaction and token scanner. Preserve all unrelated
  // blocks.json bytes, including formatting, BOM and unrecognized properties.
  async function sound({pr,o,old,ops,paths,read}){
    const sound=o.visual?.sound, prior=old?.visual?.sound;
    if(!sound&&!prior)return;
    const key=o.namespace+':'+o.slug,path=paths.RP+'/blocks.json';
    const before=await read(pr.fileSystem,path);
    const source=before??'{\n  "format_version": [1, 1, 0]\n}\n';
    let data,layout;
    try{
      data=JSON.parse(source.replace(/^\uFEFF/,''));
      if(!object(data))throw Error();
      layout=members(source,0);
    }catch{throw Error(tr('No puedo actualizar ')+path+tr(' sin riesgo de perder datos. Conserva el archivo y elige una apariencia del juego.'))}
    const entry=layout.keys.get(key);
    if(prior?(!entry||!object(data[key])||Object.keys(data[key]).length!==1||data[key].sound!==prior):!!entry)
      throw Error(tr('El archivo ')+path+tr(' cambió fuera del asistente. Se conserva intacto. Crea una copia con otro nombre.'));
    if(sound===prior)return;
    let after;
    if(!sound)after=remove(source,layout,key);
    else if(entry){
      const s=members(source,entry.value).keys.get('sound');
      after=source.slice(0,s.value)+source.slice(s.value).replace(/^\s*"([^"\\]|\\.)*"/,' '+JSON.stringify(sound));
    }else{
      const nl=source.includes('\r\n')?'\r\n':'\n';
      after=source.slice(0,layout.first)+nl+'  '+JSON.stringify(key)+': '+JSON.stringify({sound})+
        (layout.keys.size?',':nl)+source.slice(layout.first);
    }
    ops.push({path,before,after});
  }
  globalThis.ArtFiles = {apply, plan, sound};
})();
