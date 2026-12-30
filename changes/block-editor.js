// Compiled inside the inherited preset, Monaco and tree module by block_presets.py.
// Only built-in block presets receive these substitutions. Extension models remain private.
function sbBlockWords() {
  const labels={
    en:['Basic Block','Creative category','Render method','Sound','Shadow intensity','Dim faces according to their direction'],
    es:['Bloque básico','Categoría creativa','Método de renderizado','Sonido','Intensidad de las sombras','Oscurecer cada cara según su dirección'],
    pt:['Bloco básico','Categoria criativa','Método de renderização','Som','Intensidade das sombras','Escurecer as faces conforme a direção'],
    fr:['Bloc de base','Catégorie créative','Méthode de rendu','Son','Intensité des ombres','Assombrir les faces selon leur orientation'],
    de:['Einfacher Block','Kreativkategorie','Rendermethode','Klang','Schattenstärke','Flächen je nach Ausrichtung abdunkeln'],
    ru:['Базовый блок','Категория в творческом режиме','Метод отрисовки','Звук','Интенсивность теней','Затемнять грани в зависимости от направления'],
    zh:['基础方块','创造模式分类','渲染方式','声音','阴影强度','根据朝向调暗方块面'],
    'zh-TW':['基本方塊','創造模式分類','算繪方式','音效','陰影強度','依據朝向調暗方塊表面'],
    ja:['基本ブロック','クリエイティブのカテゴリ','描画方法','サウンド','影の強さ','向きに応じて面を暗くする'],
    ko:['기본 블록','크리에이티브 범주','렌더링 방식','소리','그림자 강도','방향에 따라 면 어둡게 하기'],
    nl:['Basisblok','Creatieve categorie','Rendermethode','Geluid','Schaduwsterkte','Vlakken afhankelijk van hun richting donkerder maken']
  };
  return labels[globalThis.BridgeLocale?.code]||labels.en;
}
function sbBlockPreset(path,preset) {
  if (path!=='file:///data/packages/minecraftBedrock/preset/block/v1.20.80/basic/manifest.json') return preset;
  const [name,...labels]=sbBlockWords();
  const fields=preset.fields.map(row=>{
    const index=['SB_CATEGORY','SB_RENDER','SB_SOUND'].indexOf(row[1]);
    return index<0?row:[labels[index]+' · '+row[0],row[1],row[2]];
  });
  return {...preset,name,fields,description:labels.slice(0,3).join(' · ')};
}
function sbBlockModels(source,config) {
  if (!source.startsWith('file:///data/packages/minecraftBedrock/preset/')) return {};
  const simple=source.endsWith('/simpleFile/block/manifest.json');
  if (!simple && !source.includes('/preset/block/v1.20.80/')) return {};
  const api=globalThis.SuperiorBedrock;
  const {version,stable,provisional}=api.context({},{target:config.targetVersion});
  return {SB_BLOCK_FORMAT:provisional?stable:version||(simple?stable:'1.20.80')};
}
function sbBlockFile(path,name,text) {
  if (name!=='block.json'||!path.startsWith('file:///data/packages/minecraftBedrock/preset/')) return text;
  if (!path.endsWith('/block/v1.20.80/ore')&&!path.endsWith('/simpleFile/block')) return text;
  const data=JSON.parse(text), body=data['minecraft:block'];
  const api=globalThis.SuperiorBedrock,rules=api.blockRules(data.format_version);
  const mining=body.components['minecraft:destructible_by_mining'];
  if (mining && rules.miningTicks) {
    mining[rules.miningField]=mining.seconds_to_destroy*20;
    delete mining.seconds_to_destroy;
  }
  if (path.endsWith('/simpleFile/block')&&api.compare(data.format_version,'1.20.80')>=0)
    body.description.menu_category={category:'construction'};
  return JSON.stringify(data,null,'\t');
}
function sbBlockSchemas(schemas,project) {
  const uri='file:///data/packages/minecraftBedrock/schema/block/main.json';
  const data=schemas[uri],target=project?.config?.get()?.targetVersion;
  if (!data) return;
  const words=sbBlockWords();
  for (const branch of data.schema.allOf) {
    const text=branch.if?.properties?.format_version?.enum?.[0];
    if (!text||!globalThis.SuperiorBedrock?.blockRules(text).numericAO) continue;
    const path=new URL('./v1.26.0/components/mobile-'+text+'-material_instances.json',uri).href;
    const entry=schemas[path];
    if (!entry) continue;
    const instance=entry.schema.definitions.material_instance;
    const props=instance.properties;
    const ao=props.ambient_occlusion;
    const properties={...props,
      ambient_occlusion:{...ao,title:words[4],description:words[4]+' · '+ao.minimum+'–'+ao.maximum+' · '+ao.default.toFixed(1)},
      face_dimming:{...props.face_dimming,description:words[5]}};
    schemas[path]={...entry,schema:{...entry.schema,definitions:{...entry.schema.definitions,
      material_instance:{...instance,properties}}}};
  }
  if (typeof target!=='string') return;
  // Don't mutate the shared or signed definition set when switching projects.
  const allOf=data.schema.allOf.slice();
  const match=allOf.find(branch=>{
    const rule=branch.if?.properties?.format_version;
    return rule?.enum?.includes(target)||rule?.const===target||rule?.pattern&&new RegExp(rule.pattern).test(target);
  });
  if (match) allOf.push({if:{not:{required:['format_version']}},then:match.then});
  schemas[uri]={...data,schema:{...data.schema,allOf}};
}
function sbBlockValues(project,doc,path) {
  if (path?.[0]!=='minecraft:block'||!doc?.['minecraft:block']) return [];
  const values=globalThis.SBBlockAssist?.suggest?.(project,doc,path);
  if (!Array.isArray(values)) return [];
  return Array.from(new Set(values.filter(x=>typeof x==='string'&&x.length>0))).slice(0,256);
}
function sbBlockCompanion(project,doc,path) {
  const root=doc?.['minecraft:block'];
  if (!root||path?.[0]!=='minecraft:block'||path.at(-1)!=='components') return;
  const permutation=path.length===4&&path[1]==='permutations';
  if (!permutation&&path.length!==2) return;
  const target=doc.format_version||project?.config?.get()?.targetVersion;
  if (!globalThis.SuperiorBedrock?.blockRules(target).pair) return;
  const components=permutation?root.permutations?.[path[2]]?.components:root.components;
  if (!components||typeof components!=='object'||Array.isArray(components)) return;
  const geo='minecraft:geometry',mat='minecraft:material_instances';
  const present=key=>Object.hasOwn(components,key)||permutation&&Object.hasOwn(root.components||{},key);
  if (present(geo)&&present(mat)) return;
  const fields={};
  if (!present(geo)) fields[geo]='minecraft:geometry.full_block';
  if (!present(mat)) {
    const alias=globalThis.SBBlockAssist?.texture?.(project,doc);
    const texture=typeof alias==='string'&&alias?alias:'cobblestone';
    fields[mat]={'*':{texture,render_method:'opaque'}};
  }
  const label=Object.keys(fields).join(' + ')+' · '+(fields[mat]?fields[mat]['*'].texture+' · opaque':fields[geo]);
  return {fields,label};
}
function sbTreeCompletions(editor,node,items) {
  if (!node||editor.schemaRoot?.location!=='file:///data/packages/minecraftBedrock/schema/block/main.json') return items;
  let path;
  try {path=node.path} catch {return items}
  const project=editor.parent.project,doc=editor.tree.toJSON();
  const pair=editor.selections.length===1&&sbBlockCompanion(project,doc,path);
  if (pair) items.unshift({type:'snippet',label:pair.label,value:[pair.label,pair.fields]});
  const values=sbBlockValues(project,doc,path);
  if(path?.at(-1)==='components'){
    if(editor.selections.length===1)for(const label of values)
      items.push({type:'snippet',label,value:[label,{[label]:{}}]});
  } else for (const value of values) items.push({type:'value',label:value,value});
  return items;
}
function sbBlockCursorDoc(model,position,location) {
  if (location.path[0]!=='minecraft:block') return {};
  const text=model.getValue(),node=location.previousNode;
  const offset=node?.offset??model.getOffsetAt(position);
  const tail=text.slice(offset+(node?.length||0));
  const fill=location.isAtPropertyKey?'"":null':'null';
  try {return U.parse(text.slice(0,offset)+fill+(/^\s*"/.test(tail)?',':'')+tail)} catch {return {}}
}
function sbMonacoCompletions(languages,project,doc,location,model,position) {
  if (!doc?.['minecraft:block']||location.path[0]!=='minecraft:block') return [];
  const {previousNode:node,path,isAtPropertyKey}=location;
  const offset=model.getOffsetAt(position);
  const replace=node&&node.offset<=offset&&offset<=node.offset+node.length;
  const from=replace?model.getPositionAt(node.offset):position;
  const to=replace?model.getPositionAt(node.offset+node.length):position;
  if (from.lineNumber!==to.lineNumber) return [];
  const range={startLineNumber:from.lineNumber,startColumn:from.column,endLineNumber:to.lineNumber,endColumn:to.column};
  if (isAtPropertyKey) {
    const parent=path.slice(0,-1);
    const pair=sbBlockCompanion(project,doc,parent);
    const custom=parent.at(-1)==='components'?sbBlockValues(project,doc,parent):[];
    const tail=model.getValue().slice(replace?node.offset+node.length:offset).trimStart();
    const comma=tail.startsWith('"')?',':'';
    // A key being replaced already has its own value. Never reset parameters.
    const existing=tail.startsWith(':');
    const suggestions=custom.map(label=>({label,range,kind:languages.CompletionItemKind.Property,
      insertText:JSON.stringify(label)+(existing?'':': {}'+comma)}));
    if(!pair||existing)return suggestions;
    const text=JSON.stringify(pair.fields,null,'\t').slice(2,-2).replace(/^\t/gm,'');
    return [{label:pair.label,sortText:'!'+pair.label,range,kind:languages.CompletionItemKind.Snippet,insertText:text+comma},...suggestions];
  }
  // Replace the entire JSON string. No snippet interpolation of resource identifiers.
  if (replace&&node.type!=='string') return [];
  return sbBlockValues(project,doc,path).map(label=>({
    label,range,kind:languages.CompletionItemKind.Value,insertText:JSON.stringify(label)
  }));
}
