async () => {
  const {De, op, d, Ti, pi, Et} = window.__tree
  const project = d.instance.project
  const path = project.config.getAvailablePacks().behaviorPack
  const failures = []
  const check = (v, m) => { if (!v) failures.push(m) }
  const counts = {}
  const kinds = [['block','blocks','minecraft:geometry','minecraft:jukebox_playlist_source'],['item','items','minecraft:icon','minecraft:kinetic_weapon'],['entity','entities','minecraft:health','minecraft:can_stand_on_brittle_ice']]
  for (const [kind, folder, basic, newest] of kinds) {
    const filename = path+'/'+folder+'/treecheck.json'
    const id = 'minecraft:'+kind
    const editor = Object.assign(Object.create(op.prototype), {type:'treeEditor', parent:{getPath:()=>filename},updateSuggestions(){}})
    editor.createSchemaRoot()
    check(editor.schemaRoot?.location?.endsWith('/'+kind+'/main.json'),kind+' file type not recognized')
    function suggestions(version, body, keys) {
      const doc = {format_version:version,[id]:{description:{identifier:'treecheck:example'},...body}}
      editor.tree = Ti(editor, doc)
      const node = editor.tree.get([id,...keys])
      editor.selections = [node]
      return pi(editor.getSuggestions(node)).filter(x=>['object','array','value'].includes(x.type))
    }
    function suggest(version, body, keys) {
      return new Set(suggestions(version,body,keys).map(x=>x.value))
    }
    counts[kind] = {}
    for (const bad of ['bad', '1.26.80x', '1.27', '0.27.100', '1.26.070']) {
      check(!suggest(bad,{components:{}},['components']).has(newest),kind+' accepted invalid or older '+bad)
    }
    for (const version of ['1.21.130','1.26.0','1.26.10','1.26.20','1.26.30','1.26.40','1.26.45','1.26.50','1.26.60','1.26.70','1.26.71','1.26.80','1.26.100','1.27.0','2.0.0']) {
      const name = kind+' '+version
      const values = suggest(version,{components:{}},['components'])
      counts[kind][version] = [...values].filter(x=>String(x).startsWith('minecraft:')).length
      check(values.has(basic), name+' missing '+basic)
      const [major,minor,patch] = version.split('.').map(Number)
      const modern = major > 1 || minor > 26 || minor === 26 && patch >= 70
      if (kind==='block' && (modern || minor===26 && patch>=20)) {
        const main = suggestions(version,{components:{}},['components'])
        const perm = suggestions(version,{permutations:[{condition:'true',components:{}}]},['permutations',0,'components'])
        for(const items of [main,perm]) check(items.some(x=>x.type==='array' && x.value==='minecraft:tags'),name+' missing list tag suggestion')
      }
      if (kind==='entity' && (modern || minor===26 && patch>=50)) {
        const timer='minecraft:timer'
        const group = {component_groups:{'dr:group':{[timer]:{time:{}}}}}
        const base = {components:{[timer]:{time:{}}}}
        const ranges = [suggest(version,base,['components',timer,'time']),
          suggest(version,group,['component_groups','dr:group',timer,'time'])]
        for(const fields of ranges) check(fields.has('min') && fields.has('max'),name+' missing timer range keys')
      }
      if (kind==='item') check(suggestions(version,{components:{}},['components']).some(x=>x.type==='object' && x.value==='minecraft:tags'),name+' lost item tags object')
      if (kind!=='item') check(values.has(newest)===modern,name+' wrong version for '+newest)
      if (kind==='item' && (modern || minor===26 && patch >= 30)) {
        check(values.has(newest),name+' missing '+newest)
        const fields = suggest(version,{components:{[newest]:{damage_conditions:{}}}},['components',newest,'damage_conditions'])
        check(fields.has('min_relative_speed'),name+' missing nested kinetic speed')
        const enums = suggest(version,{components:{'minecraft:use_modifiers':{start_using:''}}},['components','minecraft:use_modifiers','start_using'])
        check(enums.has('always') && enums.has('if_first'),name+' missing start_using values')
      }
      if (kind==='item' && !modern && patch < 30) {
        const fields = suggest(version,{components:{'minecraft:use_modifiers':{}}},['components','minecraft:use_modifiers'])
        check(!fields.has('start_using'), name+' should not expose start_using')
      }
      if (kind==='entity' && modern) {
        const group = suggest(version,{component_groups:{'treecheck:test':{}}},['component_groups','treecheck:test'])
        check(group.has(basic),name+' missing core group component')
        check(group.has(newest),name+' missing new group component')
      }
      if (kind==='block' && modern) {
        const perm = suggest(version,{permutations:[{condition:'true',components:{}}]},['permutations',0,'components'])
        check(perm.has(basic),name+' missing core permutation component')
        check(!perm.has('minecraft:block_entity'),name+' should exclude block_entity in permutations')
      }
    }
  }

  // Open real Tree Editor tabs in the temporary project, as Open With does.
  const ticks = async test => {
    for (let i=0; i<120; i++) {
      if (test()) return true
      await new Promise(resolve=>setTimeout(resolve,25))
    }
    return false
  }
  const tabs = {}
  for (const [kind, folder, basic, newest] of kinds) {
    const file = 'BP/'+folder+'/treecheck.json'
    const id = 'minecraft:'+kind
    await project.fileSystem.writeJSON(file,{format_version:'1.26.70',[id]:{description:{identifier:'treecheck:example'},components:{}}},true)
    const tab = new Et(project.tabSystem, await project.fileSystem.getFileHandle(file), 'off')
    await project.tabSystem.add(tab)
    if (!await ticks(()=>tab._treeEditor?.schemaRoot)) {
      failures.push('Tab has no active schema for '+file)
      continue
    }
    const editor = tab.treeEditor
    const before = editor.propertySuggestions
    editor.setSelection(editor.tree.get([id,'components']))
    check(await ticks(()=>editor.propertySuggestions!==before),file+' suggestions never refreshed')
    const labels = new Set(editor.propertySuggestions.filter(s=>s.type!=='snippet' && String(s.value).startsWith('minecraft:')).map(s=>s.value))
    tabs[kind] = labels.size
    check(tab.isSelected && labels.has(basic) && labels.has(newest),file+' tab lacks expected components')
  }
  return {schemaCount:Object.keys(De.lib).length, counts, tabs, failures}
}
