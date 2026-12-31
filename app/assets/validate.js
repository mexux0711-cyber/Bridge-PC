// Bridge Mobile, IMe. GPL-3.0.
// Reference: https://learn.microsoft.com/minecraft/creator/reference/content/addonsreference/packmanifest
// Read-only. The caller supplies parsed manifests and a pack-relative file checker.
globalThis.validatePacks = async function validatePacks(packs) {
  const tr=globalThis.BridgeLocale?.text||(s=>s);
  const rules = globalThis.PackRules;
  const issues = [], used = new Map(), headers = new Map(), refs = [];
  const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const text = v => typeof v === 'string' && v.trim().length > 0;
  const uuid = v => typeof v === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v);
  const vector = v => Array.isArray(v) && v.length === 3 && v.every(x => Number.isSafeInteger(x) && x >= 0);
  const semver = v => typeof v === 'string' && /^\d+\.\d+\.\d+(?:-[\w-]+(?:\.[\w-]+)*)?(?:\+[\w-]+(?:\.[\w-]+)*)?$/.test(v);
  const version = v => vector(v) ? v.join('.') : semver(v) ? v : null;
  for (const {path, data, exists} of packs) {
    const add = (level, message, partial=false) => issues.push({level, path, message, ...(partial?{partial:true}:{})});
    const error = message => add('error', message);
    if (!obj(data)) { error(tr('El manifiesto debe ser un objeto JSON.')); continue; }
    const {header, modules, dependencies, format_version: fmt} = data;
    if (!Number.isInteger(fmt) || fmt < 1) error(tr('Usa un número entero positivo en format_version.'));
    if (fmt > rules.format) { add('info', tr('Formato más reciente que el validador. Se omite esta revisión.'),true); continue; }
    const modern = fmt === rules.format;
    const types = Array.isArray(modules) ? modules.map(m => m?.type) : [];
    const pack = types.some(t => t === 'skin_pack' || t === 'world_template') ? 'other' :
      types.includes('resources') ? 'RP' : types.some(t => t === 'data' || t === 'script') ? 'BP' : 'other';
    for (const problem of rules.validate(data.settings, {format:fmt, pack, version:header?.min_engine_version})) {
      add(problem.level, problem.field + ' · ' + problem.message);
    }
    if (modern && !data.metadata?.authors?.length && !data.metadata?.author)
      add('info', tr('En algunas versiones de prueba, el formato 3 necesita un autor en metadata.authors.'));
    function checkType(field, valid) {
      if (!valid) error(field + ' · ' + tr('Revisa el tipo y el valor de esta propiedad.'));
    }
    if (modern) {
      const meta = data.metadata;
      if (meta !== undefined) {
        checkType('metadata', obj(meta));
        if (meta?.authors !== undefined) checkType('metadata.authors', Array.isArray(meta.authors) &&
          meta.authors.every(author => typeof author === 'string'));
        for (const key of ['url', 'license', 'product_type'])
          if (meta?.[key] !== undefined) checkType('metadata.' + key, typeof meta[key] === 'string');
        if (meta?.generated_with !== undefined)
          checkType('metadata.generated_with', obj(meta.generated_with) &&
            Object.values(meta.generated_with).every(versions => Array.isArray(versions) && versions.every(text)));
      }
      if (data.capabilities !== undefined)
        checkType('capabilities', Array.isArray(data.capabilities) && data.capabilities.every(text));
      if (data.has_education_metadata !== undefined)
        checkType('has_education_metadata', typeof data.has_education_metadata === 'boolean');
      if (data.subpacks !== undefined) {
        checkType('subpacks', Array.isArray(data.subpacks));
        if (Array.isArray(data.subpacks)) for (const [index,s] of data.subpacks.entries()) {
          const key = 'subpacks[' + index + ']';
          checkType(key, obj(s) && text(s.name) && text(s.folder_name));
          checkType(key + '.memory_performance_tier', Number.isInteger(s?.memory_performance_tier) &&
            s.memory_performance_tier >= 0 && s.memory_performance_tier <= 5);
        }
      }
    }
    function checkId(id, field) {
      if (!uuid(id)) return error(field + tr(' necesita un UUID con grupos de 8-4-4-4-12 caracteres hexadecimales.'));
      const key = id.toLowerCase();
      if (used.has(key)) error(field + tr(' repite el UUID de ') + used.get(key) + tr('. Genera uno único.'));
      else used.set(key, path + ' · ' + field);
    }
    function checkVersion(v, field, requireString = modern) {
      if (!(modern ? rules.semver(v) : semver(v)) && (requireString || !vector(v))) {
        error(field + (requireString ? tr(' requiere texto como "1.0.0".') : tr(' requiere tres números como [1, 0, 0] o una versión como "1.0.0".')));
      }
    }
    if (!obj(header)) error(tr('Falta un objeto header con los datos del paquete.'));
    else {
      if (!text(header.name)) error(tr('Escribe el nombre del paquete en header.name.'));
      checkId(header.uuid, 'header.uuid');
      checkVersion(header.version, 'header.version');
      if (uuid(header.uuid)) headers.set(header.uuid.toLowerCase(), {path, v: version(header.version)});
      if (modern) {
        if (header.pack_scope !== undefined)
          checkType('header.pack_scope', ['any','world','global'].includes(header.pack_scope));
        for (const key of ['allow_random_seed','lock_template_options','platform_locked'])
          if (header[key] !== undefined) checkType('header.' + key, typeof header[key] === 'boolean');
        for (const key of ['description','pack_optimization_version'])
          if (header[key] !== undefined) checkType('header.' + key, typeof header[key] === 'string');
      }
      if (header.min_engine_version !== undefined || (fmt >= 2 && types.some(t => ['script','resources','data'].includes(t)))) {
        if (header.min_engine_version === undefined) error(tr('Indica la versión mínima de Minecraft en header.min_engine_version.'));
        else checkVersion(header.min_engine_version, 'header.min_engine_version');
      }
      if (header.base_game_version !== undefined && header.base_game_version !== '*') checkVersion(header.base_game_version, 'header.base_game_version');
    }
    if (!Array.isArray(modules) || !modules.length) error(tr('Añade al menos un módulo a la lista modules.'));
    else for (const [index, m] of modules.entries()) {
      const k = 'modules[' + index + ']';
      if (!obj(m)) { error(k + tr(' debe ser un objeto.')); continue; }
      if (!text(m.type)) error(tr('Indica el tipo de módulo en ') + k + '.type.');
      checkId(m.uuid, k + '.uuid');
      checkVersion(m.version, k + '.version');
      if (modern && m.description !== undefined) checkType(k+'.description', typeof m.description === 'string');
      if (m.type !== 'script') continue;
      if (m.language !== 'javascript') error(tr('Usa "javascript" en ') + k + '.language.');
      if (!text(m.entry)) { error(tr('Falta ') + k + tr('.entry. Indica el archivo inicial, por ejemplo scripts/main.js.')); continue; }
      const entry = m.entry.replace(/^(?:\.\/)+/, '');
      if (/^[a-z]+:|[\\\x00-\x1f]/i.test(entry) || entry.split('/').some(s => !s || s === '.' || s === '..')) {
        error(tr('Usa una ruta relativa dentro del paquete en ') + k + '.entry.'); continue;
      }
      if (typeof exists === 'function') {
        try {
          if (!await exists(entry)) add('warning', tr('No se encontró ') + entry + tr('. Revisa ') + k + tr('.entry o confirma que la compilación genera ese archivo.'));
        } catch { add('info', tr('No se pudo comprobar el archivo ') + entry + '.',true); }
      }
    }
    if (dependencies === undefined) continue;
    if (!Array.isArray(dependencies)) { error(tr('dependencies debe ser una lista.')); continue; }
    for (const [index, d] of dependencies.entries()) {
      const k = 'dependencies[' + index + ']';
      if (!obj(d)) { error(k + tr(' debe ser un objeto.')); continue; }
      if (d.module_name !== undefined) {
        if (d.uuid !== undefined || !text(d.module_name)) error(tr('Usa solo module_name con el nombre del módulo en ') + k + '.');
        if (!modern || !rules.versionSelectors.includes(d.version)) checkVersion(d.version, k + '.version', true);
        if (modern && d.optional !== undefined) checkType(k + '.optional', typeof d.optional === 'boolean');
      } else {
        if (!uuid(d.uuid)) error(tr('En ') + k + tr(' indica el UUID del encabezado de otro paquete o el module_name de una API.'));
        else refs.push({id:d.uuid.toLowerCase(), k, add, path, v:version(d.version)});
        checkVersion(d.version, k + '.version');
      }
    }
  }
  for (const {id, k, add, path, v} of refs) {
    const target = headers.get(id);
    if (!target && used.has(id)) add('error', k + tr(' apunta a un módulo. Usa el UUID de header del paquete.'));
    else if (!target) add('info', k + tr(' hace referencia al UUID ') + id + tr(' fuera de los paquetes revisados. Comprueba que esté disponible.'));
    else if (target.path === path) add('error', k + tr(' hace referencia al propio paquete.'));
    else if (v && target.v && v !== target.v) add('warning', k + tr(' pide la versión ') + v + tr(' y ') + target.path + tr(' declara ') + target.v + tr('. Revisa ambas versiones.'));
  }
  return issues;
};
