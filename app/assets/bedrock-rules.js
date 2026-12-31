// Superior Bridge · IMe and hirxs · GPL-3.0
// The package compiler reads this literal as plain JSON. Keep boundary changes here.
(() => {
  'use strict'
  const contract = {
    "revision": 1,
    "stable": "1.26.70",
    "visuals": "1.19.40",
    "placement": "1.20.20",
    "sixteenWayPreview": "1.26.30",
    "sixteenWay": "1.26.40",
    "multiBlock": "1.26.40",
    "pair": "1.21.80",
    "experimentalAO": "1.21.50",
    "mixedAO": "1.21.60",
    "numericAO": "1.26.20",
    "strictBlocks": "1.26.20",
    "ao": {"min": 0, "max": 10, "default": 1},
    "materialLimit": 64,
    "renderMethods": ["opaque", "double_sided", "blend", "alpha_test", "alpha_test_single_sided", "blend_to_opaque", "alpha_test_to_opaque", "alpha_test_single_sided_to_opaque"],
    "miningTicks": "1.26.70",
    "culling": "1.20.60",
    "cullingShape": "1.26.30",
    "customV2": "1.21.90",
    "redstone": "1.21.40",
    "itemSpeeds": "1.21.50",
    "lavaFlammable": "1.26.30",
    "fullBlockRotation": "1.26.0",
    "blockTags": "1.26.20",
    "blockEntity": "1.26.20",
    "itemTags": "1.20.50",
    "biomeTags": "1.20.60",
    "timer": "1.26.50",
    "strictEntities": "1.26.60",
    "connections": "1.21.130",
    "connectionsStable": "1.26.0",
    "jukebox": "1.26.70",
    "cornerBoxes": "1.26.70",
    "bounds": [16, 24, 16],
    "directions": ["north", "east", "south", "west"],
    "tagPattern": "^[^\\s:]+:[^\\s:]+$",
    "movements": ["none", "waves", "bobbing"],
    "discounts": ["cured_discount", "max_cured_discount"],
    "sounds": ["begin_transform_sound", "transformation_sound"],
    "nonNegative": ["value", "block_radius", "block_max"],
    "probabilities": ["block_assist_chance", "block_chance"]
  }

  const notes = 'https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-60-changelog'
  const latest = 'https://www.minecraft.net/en-us/article/minecraft--bedrock-edition-26-70-changelog'
  const tagsURL = 'https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.20?view=minecraft-bedrock-stable'
  const blockURL = 'https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/'
  const componentURL = key => blockURL+'blockcomponents/minecraftblock_'+key.slice('minecraft:'.length)
  const geom = 'minecraft:geometry', mat = 'minecraft:material_instances'
  const mining = 'minecraft:destructible_by_mining', redstone = 'minecraft:redstone_conductivity'
  // Union of the packaged block component indexes plus their historical keys.
  // This is only a spelling hint. Unknown or external components are never removed.
  const componentNames=new Set(('block_entity block_light_absorption block_light_emission block_light_filter '+
    'chest_obstruction collision_box connection_rule crafting_table custom_components destroy_time destructible_by_explosion '+
    'destructible_by_mining destruction_particles display_name embedded_visual enchantment_power_transmitter entity_fall_on '+
    'explosion_resistance flammable flower_pottable friction geometry instrument_sound item_visual jukebox_playlist_source '+
    'leashable light_dampening light_emission liquid_detection loot map_color material_instances movable neighbor_change '+
    'placement_filter precipitation_interactions random_offset redstone_conductivity redstone_consumer redstone_producer '+
    'replaceable selection_box sound support tags tick transformation vibration_properties unit_cube bone_visibility '+
    'breathability queued_ticking random_ticking').split(' ').map(k=>'minecraft:'+k))
  const text = value => typeof value === 'string' && !!value.trim()
  const connectionURL = 'https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_connection_rule'
  const timerURL = 'https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_timer?view=minecraft-bedrock-stable'
  const tag = new RegExp(contract.tagPattern)
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)
  // Keep standalone inspectors usable in tests and workers without a UI catalog.
  // Prefer the installed dictionary. Some editor languages share the English shell.
  const locales=['pt','fr','de','ru','zh','zh-TW','ja','ko','nl']
  const messages=new Map([
    ['This geometry needs a material to display its texture.',[
      'Esta geometria precisa de um material para exibir a textura.','Cette géométrie nécessite un matériau pour afficher sa texture.',
      'Diese Geometrie braucht ein Material für ihre Textur.','Для отображения текстуры этой геометрии нужен материал.',
      '此几何体需要材质才能显示纹理。','此幾何體需要材質才能顯示紋理。','テクスチャの表示にはマテリアルが必要です。',
      '텍스처를 표시하려면 이 지오메트리에 재질이 필요합니다.','Deze geometrie heeft een materiaal nodig om de textuur te tonen.']],
    ['This material needs a block geometry.',[
      'Este material precisa de uma geometria de bloco.','Ce matériau nécessite une géométrie de bloc.',
      'Dieses Material braucht eine Blockgeometrie.','Для этого материала нужна геометрия блока.',
      '此材质需要方块几何体。','此材質需要方塊幾何體。','このマテリアルにはブロックの形状が必要です。',
      '이 재질에는 블록 지오메트리가 필요합니다.','Dit materiaal heeft blokgeometrie nodig.']],
    ['Add minecraft:material_instances using a verified terrain texture.',[
      'Adicione minecraft:material_instances com uma textura de terreno verificada.','Ajoutez minecraft:material_instances avec une texture de terrain vérifiée.',
      'Füge minecraft:material_instances mit einer geprüften Geländetextur hinzu.','Добавьте minecraft:material_instances с проверенной текстурой.',
      '使用已验证的地形纹理添加 minecraft:material_instances。','使用已驗證的地形紋理新增 minecraft:material_instances。',
      '確認済みの地形テクスチャで minecraft:material_instances を追加してください。','확인된 지형 텍스처로 minecraft:material_instances를 추가하세요.',
      'Voeg minecraft:material_instances toe met een gecontroleerde terreintextuur.']],
    ['Choose a geometry. For a cube use minecraft:geometry.full_block.',[
      'Escolha a geometria. Para um cubo use minecraft:geometry.full_block.','Choisissez la géométrie. Pour un cube, utilisez minecraft:geometry.full_block.',
      'Wähle eine Geometrie. Für Würfel eignet sich minecraft:geometry.full_block.','Выберите геометрию. Для куба используйте minecraft:geometry.full_block.',
      '选择几何体。立方体使用 minecraft:geometry.full_block。','選擇幾何體。立方體使用 minecraft:geometry.full_block。',
      '形状を選びます。立方体には minecraft:geometry.full_block を使います。','지오메트리를 선택하세요. 정육면체에는 minecraft:geometry.full_block을 사용하세요.',
      'Kies een geometrie. Gebruik minecraft:geometry.full_block voor een kubus.']],
    ['Since 1.21.80 these components work together. A blocks.json texture cannot replace either one.',[
      'Desde 1.21.80 os dois componentes são necessários. Uma textura em blocks.json não os substitui.',
      'Depuis la version 1.21.80, ces deux composants sont requis ensemble. Une texture dans blocks.json ne suffit pas.',
      'Ab 1.21.80 gehören beide Komponenten zusammen. Eine Textur in blocks.json reicht nicht.',
      'С версии 1.21.80 эти компоненты нужны вместе. Текстуры из blocks.json недостаточно.',
      '从 1.21.80 起，这两个组件必须一起使用。仅在 blocks.json 中设置纹理是不够的。',
      '從 1.21.80 起，這兩個元件必須一起使用。只在 blocks.json 中設定紋理並不足夠。',
      '1.21.80 以降は両方のコンポーネントが必要です。blocks.json のテクスチャだけでは足りません。',
      '1.21.80부터 두 구성 요소를 함께 사용해야 합니다. blocks.json의 텍스처만으로는 부족합니다.',
      'Vanaf 1.21.80 horen deze onderdelen bij elkaar. Een textuur in blocks.json is onvoldoende.']],
    ['Minecraft may reject the block.',[
      'O Minecraft pode rejeitar o bloco.','Minecraft risque de refuser le bloc.','Minecraft könnte den Block ablehnen.',
      'Minecraft может отклонить блок.','Minecraft 可能会拒绝此方块。','Minecraft 可能會拒絕此方塊。',
      'ブロックが読み込まれない可能性があります。','Minecraft에서 블록을 불러오지 못할 수 있습니다.','Minecraft kan het blok weigeren.']],
    ['Check shadow intensity on material ',[
      'Verifique a intensidade da sombra no material ','Vérifiez l’intensité des ombres du matériau ',
      'Prüfe die Schattenstärke für das Material ','Проверьте интенсивность теней материала ',
      '请检查材质的阴影强度 ','請檢查材質的陰影強度 ','影の強さを確認するマテリアル ',
      '그림자 강도를 확인할 재질 ','Controleer de schaduwsterkte voor materiaal ']],
    ['This format requires a number for shadow intensity.',[
      'Este formato exige um número para a intensidade das sombras.','Ce format exige une valeur numérique pour l’intensité des ombres.',
      'Dieses Format erwartet eine Zahl für die Schattenstärke.','В этом формате интенсивность теней задаётся числом.',
      '此格式中的阴影强度必须是数字。','此格式中的陰影強度必須是數字。','この形式では影の強さを数値で指定します。',
      '이 형식에서는 그림자 강도를 숫자로 지정해야 합니다.','In dit formaat moet de schaduwsterkte een getal zijn.']],
    ['Choose a shadow intensity from 0.0 to 10.0. The default is 1.0.',[
      'Escolha uma intensidade de 0.0 a 10.0. O padrão é 1.0.','Choisissez une intensité de 0.0 à 10.0. La valeur par défaut est 1.0.',
      'Wähle eine Schattenstärke von 0.0 bis 10.0. Standard ist 1.0.','Задайте значение от 0.0 до 10.0. По умолчанию используется 1.0.',
      '请选择 0.0 到 10.0 之间的阴影强度，默认值为 1.0。','請選擇 0.0 到 10.0 之間的陰影強度，預設值為 1.0。',
      '影の強さを 0.0 から 10.0 の範囲で選択してください。既定値は 1.0 です。','그림자 강도를 0.0에서 10.0 사이로 설정하세요. 기본값은 1.0입니다.',
      'Kies een schaduwsterkte van 0.0 tot 10.0. De standaard is 1.0.']],
    ['Minecraft may skip this component or fail to load the file.',[
      'O Minecraft pode ignorar o componente ou não carregar o arquivo.','Minecraft peut ignorer le composant ou échouer à charger le fichier.',
      'Minecraft könnte die Komponente ignorieren oder die Datei nicht laden.','Minecraft может пропустить компонент или не загрузить файл.',
      'Minecraft 可能会跳过此组件或无法加载文件。','Minecraft 可能會略過此元件或無法載入檔案。',
      'コンポーネントが無視されるか、ファイルの読み込みに失敗する可能性があります。','구성 요소를 건너뛰거나 파일을 불러오지 못할 수 있습니다.',
      'Minecraft kan het onderdeel overslaan of het bestand niet laden.']],
    ['Use the verified terrain texture',[
      'Usar a textura de terreno verificada','Utiliser la texture de terrain vérifiée','Geprüfte Geländetextur verwenden',
      'Использовать проверенную текстуру','使用已验证的地形纹理','使用已驗證的地形紋理','確認済み地形テクスチャを使う',
      '확인된 지형 텍스처 사용','Gecontroleerde terreintextuur gebruiken']],
    ['Register the local image',[
      'Registrar a imagem local','Enregistrer l’image locale','Lokales Bild registrieren','Зарегистрировать локальное изображение',
      '注册本地图片','註冊本機圖片','ローカル画像を登録','로컬 이미지 등록','Lokale afbeelding registreren']],
    ['No local match. This may come from another pack or vanilla.',[
      'Sem correspondência local. Pode vir de outro pacote ou do jogo base.','Introuvable localement. Vérifiez les autres packs et le jeu de base.',
      'Lokal nicht gefunden. Prüfe andere Pakete und das Basisspiel.','Нет локального совпадения. Проверьте другие наборы и базовую игру.',
      '本地未找到。请检查其他包或原版游戏。','本機找不到。請檢查其他套件或原版遊戲。','ローカルにありません。他のパックや基本ゲームを確認してください。',
      '로컬에 없습니다. 다른 팩 또는 기본 게임을 확인하세요.','Geen lokale overeenkomst. Controleer andere pakketten en het basisspel.']]
  ])
  const stateMessages={
    unknown:['State not found on this block','Este bloque no tiene este estado','Estado ausente neste bloco','État absent de ce bloc','Zustand für diesen Block nicht gefunden','Состояние блока не найдено','此方块没有这个状态','此方塊沒有這個狀態','このブロックにない状態','이 블록에 없는 상태','Toestand ontbreekt op dit blok'],
    check:['Check the spelling and the states or traits of this block.','Revisa la ortografía, los estados y los rasgos del bloque.','Confira a grafia, os estados e as características do bloco.','Vérifiez le nom, les états et les traits du bloc.','Schreibweise, Zustände und Merkmale des Blocks prüfen.','Проверьте имя, состояния и свойства блока.','检查名称、方块状态和特性。','檢查名稱、方塊狀態和特性。','名前、状態、ブロックの特性を確認してください。','블록의 이름, 상태 및 특성을 확인하세요.','Controleer de spelling, toestanden en kenmerken van het blok.'],
    query:['Check this query','Revisa esta consulta','Verifique esta consulta','Vérifiez cette requête','Diese Abfrage prüfen','Проверьте запрос','检查此查询','檢查此查詢','このクエリを確認してください','이 쿼리를 확인하세요','Controleer deze query'],
    value:['Value outside the declared state','Valor fuera del estado declarado','Valor fora do estado declarado','Valeur hors de l’état déclaré','Wert außerhalb des definierten Zustands','Значение вне заданного состояния','值超出已声明的状态范围','值超出已宣告的狀態範圍','宣言された状態の範囲外です','선언된 상태 범위를 벗어난 값','Waarde buiten de opgegeven toestand'],
    allowed:['Allowed values','Valores permitidos','Valores permitidos','Valeurs autorisées','Erlaubte Werte','Допустимые значения','允许的值','允許的值','使用可能な値','허용되는 값','Toegestane waarden'],
    domain:['Use a list of values of one type or an integer range.','Usa una lista de valores del mismo tipo o un intervalo de enteros.','Use uma lista de valores do mesmo tipo ou um intervalo de inteiros.','Utilisez des valeurs de même type ou une plage d’entiers.','Gleichartige Werte oder einen Ganzzahlbereich verwenden.','Используйте значения одного типа или диапазон целых чисел.','使用相同类型的值列表或整数范围。','使用相同類型的值清單或整數範圍。','同じ型の値のリストまたは整数範囲を使用してください。','같은 유형의 값 목록이나 정수 범위를 사용하세요.','Gebruik waarden van hetzelfde type of een bereik van gehele getallen.'],
    impossible:['This condition can never match.','Esta condición nunca se cumple.','Esta condição nunca é atendida.','Cette condition est impossible.','Diese Bedingung trifft nie zu.','Это условие невыполнимо.','此条件永远不成立。','此條件永遠不成立。','この条件は成立しません。','충족할 수 없는 조건입니다.','Deze voorwaarde geldt nooit.'],
    overlap:['The same condition sets different values. The later rule takes priority.','La misma condición asigna valores distintos. La última regla tiene prioridad.','A mesma condição define valores diferentes. Prevalece a última regra.','La même condition définit des valeurs différentes. La dernière règle prévaut.','Gleiche Bedingung mit mehreren Werten. Die spätere Regel gilt.','При одном условии заданы разные значения. Последнее правило важнее.','相同条件设置了不同值。后面的规则优先。','相同條件設定了不同值。後面的規則優先。','同じ条件で異なる値が設定されています。後の規則が優先されます。','같은 조건에 다른 값이 있습니다. 나중 규칙이 우선합니다.','Dezelfde voorwaarde stelt andere waarden in. De laatste regel heeft voorrang.'],
    partial:['Could not check the entire condition.','No se pudo comprobar toda la condición.','Não foi possível verificar toda a condição.','La condition n’a pas pu être vérifiée en entier.','Die Bedingung konnte nicht vollständig geprüft werden.','Не удалось проверить всё условие.','无法完整检查条件。','無法完整檢查條件。','条件の一部を確認できませんでした。','조건 전체를 검사하지 못했습니다.','De voorwaarde kon niet volledig worden gecontroleerd.'],
    compare:['Compare the conditions and their values in the code editor.','Compara las condiciones y sus valores en el editor de código.','Compare as condições e os valores no editor de código.','Comparez les conditions et les valeurs dans l’éditeur de code.','Bedingungen und Werte im Code-Editor vergleichen.','Сравните условия и значения в редакторе кода.','在代码编辑器中比较条件及其值。','在程式碼編輯器中比較條件及其值。','コードエディターで条件と値を比較してください。','코드 편집기에서 조건과 값을 비교하세요.','Vergelijk de voorwaarden en de waarden in de code-editor.']
  }
  for(const [en,,...rest] of Object.values(stateMessages))messages.set(en,rest)
  const stateText=key=>tr(stateMessages[key][0],stateMessages[key][1])
  function tr(en,es){
    const locale=globalThis.BridgeLocale
    if(!locale?.code||locale.code==='en')return en
    if(locale.code==='es')return es
    const translated=locale.text?.(es)
    return translated&&translated!==es?translated:messages.get(en)?.[locales.indexOf(locale.code)]||en
  }
  const numeric = Number.isFinite
  const triple = input => {
    if (Array.isArray(input) && input.length === 3 && input.every(Number.isSafeInteger)) input = input.join('.')
    return typeof input === 'string' && /^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(input) &&
      input.split('.').map(Number).every(Number.isSafeInteger) ? input : ''
  }
  const compare = (a,b) => {
    const x = a.split('.').map(Number), y = b.split('.').map(Number)
    return x[0]-y[0] || x[1]-y[1] || x[2]-y[2]
  }
  function context(doc, opts = {}) {
    const declared = triple(doc?.format_version)
    const version = triple(opts.formatVersion) || declared || triple(opts.target) || triple(opts.minEngine)
    const stable = triple(globalThis.SuperiorDefinitions?.current?.target) || contract.stable
    const at = gate => !!version && compare(version, gate) >= 0
    return {version, stable, declared, provisional: !!version && compare(version, stable) > 0,
      blockTags: at(contract.blockTags), timer: at(contract.timer), strict: at(contract.strictEntities)}
  }
  // Builders are pure. Keep older project formats and explicit template formats intact.
  // Format gates are inclusive. Numeric AO was experimental for 1.21.50, stable
  // in 1.21.60, then mandatory in 1.26.20. Preserve the boolean default in old files.
  function blockRules(version, experiments={}) {
    const ctx=context({format_version:version})
    const rules={...ctx}
    for (const gate of ['placement','sixteenWayPreview','sixteenWay','multiBlock',
      'pair','visuals','numericAO','experimentalAO','mixedAO','culling','cullingShape',
      'customV2','redstone','itemSpeeds','lavaFlammable','miningTicks','cornerBoxes','fullBlockRotation','strictBlocks'])
      rules[gate]=!!ctx.version && compare(ctx.version,contract[gate])>=0
    const numbers = rules.mixedAO || (rules.experimentalAO && !!experiments?.upcomingCreatorFeatures)
    rules.ao={...contract.ao,default:rules.numericAO?contract.ao.default:true,
      types:rules.numericAO?['number']:numbers?['boolean','number']:['boolean']}
    rules.renderMethods=contract.renderMethods.filter(name=>rules.pair||!name.endsWith('_to_opaque'))
    rules.miningField=rules.miningTicks?'base_time_to_destroy':'seconds_to_destroy'
    return rules
  }
  function timerRange(min, max, version) {
    if (!numeric(min) || !numeric(max) || min > max || !triple(version)) throw new RangeError('minecraft:timer')
    return context({format_version: version}).timer ? {min, max} : [min, max]
  }
  function tagsFor(kind, values, version) {
    const gate = {block:contract.blockTags, item:contract.itemTags, biome:contract.biomeTags}[kind]
    if (!gate || !triple(version) || compare(triple(version), gate) < 0 || !Array.isArray(values) ||
        !values.every(v => typeof v === 'string' && v.length && (kind !== 'block' || tag.test(v)))) {
      throw new RangeError('minecraft:tags')
    }
    return kind === 'block' ? values.slice() : {tags:values.slice()}
  }
  const half='minecraft:vertical_half',sixteen='minecraft:sixteen_way_rotation'
  const position='minecraft:placement_position',direction='minecraft:placement_direction'
  const cardinal='minecraft:cardinal_direction',multi='minecraft:multi_block',visual='n_way_visual_rotation'
  const placementFields=new Map([[half,position],[sixteen,direction],['minecraft:block_face',position],
    [cardinal,direction],['minecraft:facing_direction',direction],['minecraft:corner_and_cardinal_direction',direction]])
  const placementStates=(traits,name)=>{
    const a=traits?.[name]?.enabled_states
    return Array.isArray(a)?a:[]
  }
  const connection='minecraft:connection',connections='minecraft:cardinal_connections'
  const corners='minecraft:corner_and_cardinal_direction',part='minecraft:multi_block_part'
  const nativeValues=new Map([[cardinal,contract.directions],[half,['bottom','top']],
    [sixteen,Array.from({length:16},(_,i)=>i)],['minecraft:corner',['none','inner_left','inner_right','outer_left','outer_right']],
    ...['minecraft:facing_direction','minecraft:block_face'].map(id=>[id,[...contract.directions,'up','down']]),
    ...contract.directions.map(dir=>['minecraft:connection_'+dir,[false,true]])])
  const stateLiteral=x=>typeof x==='string'?"'"+x+"'":String(x)
  function stateDomain(value){
    if(Array.isArray(value)){
      if(value.length>64)return null
      if(value.length&&value.every(v=>typeof v===typeof value[0]&&
        (typeof v==='boolean'||typeof v==='string'||Number.isSafeInteger(v))))return value
    }else if(object(value)&&object(value.values)){
      const {min,max}=value.values
      if(Number.isSafeInteger(min)&&Number.isSafeInteger(max)&&min<=max){
        if(max-min>63)return null
        return Array.from({length:max-min+1},(_,i)=>min+i)
      }
    }
    return undefined
  }
  // Only expose actual query names. Two enabled-state labels expand into
  // several states, and the multi-block domain depends on the number of parts.
  function blockDomains(description){
    const domains=new Map(),traits=description?.traits
    if(object(description?.states))
      for(const [id,value] of Object.entries(description.states))domains.set(id,stateDomain(value))
    for(const [id,trait] of placementFields)
      if(placementStates(traits,trait).includes(id)){
        if(id===corners){
          domains.set(cardinal,nativeValues.get(cardinal))
          domains.set('minecraft:corner',nativeValues.get('minecraft:corner'))
        }else domains.set(id,nativeValues.get(id))
      }
    if(placementStates(traits,connection).includes(connections))
      for(const dir of contract.directions){
        const id='minecraft:connection_'+dir
        domains.set(id,nativeValues.get(id))
      }
    if(placementStates(traits,multi).includes(part)){
      const count=traits[multi].parts??2
      domains.set(part,Number.isInteger(count)?[0,1,2,3].slice(0,Math.max(2,count)):null)
    }
    return domains
  }
  // Offer a spelling hint only when a single edit selects a unique candidate.
  function nearName(id,names){
    if(id.length>128||names.size>128)return
    let hint
    for(const name of names.keys()){
      if(typeof name!=='string'||Math.abs(id.length-name.length)>1)continue
      const [a,b]=id.length<=name.length?[id,name]:[name,id]
      let i=0
      while(i<a.length&&a[i]===b[i])i++
      const swap=a.length===b.length&&a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2)
      if(!swap&&a.slice(i+(a.length===b.length?1:0))!==b.slice(i+1))continue
      if(hint)return
      hint=name
    }
    return hint
  }
  function literal(token){
    const raw=token.raw
    if(/^(['"]).*\1$/.test(raw)&&!raw.includes('\\'))return raw.slice(1,-1)
    if(/^-?\d+(\.\d+)?$/.test(raw)&&Number.isFinite(+raw))return +raw
    if(/^(true|false)$/i.test(raw))return raw.toLowerCase()==='true'
  }
  // Molang exposes booleans as 0/1. Do not coerce quoted numbers or strings.
  const scalar=value=>typeof value==='boolean'?Number(value):value
  const sameScalar=(a,b)=>scalar(a)===scalar(b)
  // Prove impossibility only for understood, bounded predicates. A conjunction
  // intersects domains without enumerating block permutations. A union or
  // complement is exact here only when restricted to a single state.
  function conditionSet(tokens,domains){
    if(tokens.length>256)return
    let i=0
    function eat(raw){
      if(tokens[i]?.raw!==raw)return false
      i++
      return true
    }
    function atom(){
      let n=0
      while(eat('('))n++
      const t=tokens[i++]
      if(!t)return
      while(n--)if(!eat(')'))return
      return t
    }
    const reverse={'==':'==','!=':'!=','>':'<','<':'>','>=':'<=','<=':'>='}
    function term(depth,negated=false){
      if(depth>32)return
      if(eat('!')){
        const sub=term(depth+1,true)
        if(sub?.size!==1)return
        const [[id,values]]=sub
        return new Map([[id,domains.get(id).filter(v=>!values.includes(v))]])
      }
      const start=i
      let left=atom(),op=tokens[i]?.raw
      if(left&&own(reverse,op)){
        if(negated)return // !x == 1 does not mean !(x == 1).
        i++
        let right=atom()
        if(!right)return
        if(!left.name){[left,right]=[right,left];op=reverse[op]}
        const id=left.name,domain=domains.get(id),v=scalar(literal(right))
        if(!domain||v===undefined||typeof scalar(domain[0])!==typeof v||
          (typeof v!=='number'&&!['==','!='].includes(op)))return
        const subset=domain.filter(x=>{
          x=scalar(x)
          return op==='=='?x===v:op==='!='?x!==v:op==='<'?x<v:op==='>'?x>v:op==='<='?x<=v:x>=v
        })
        return new Map([[id,subset]])
      }
      i=start
      if(eat('(')){
        const sub=expr(depth+1)
        if(eat(')'))return sub
        return
      }
      const id=tokens[i++]?.name,domain=domains.get(id)
      if(domain&&typeof domain[0]==='boolean')return new Map([[id,domain.filter(Boolean)]])
    }
    function intersection(depth){
      const a=term(depth)
      if(!a)return
      while(eat('&&')){
        const b=term(depth)
        if(!b)return
        for(const [id,values] of b)
          a.set(id,a.has(id)?a.get(id).filter(v=>values.includes(v)):values)
      }
      return a
    }
    function expr(depth){
      const a=intersection(depth)
      if(!a)return
      while(eat('||')){
        const b=intersection(depth)
        if(a.size!==1||b?.size!==1)return
        const [[id,values]]=b
        if(!a.has(id))return
        a.set(id,domains.get(id).filter(v=>a.get(id).includes(v)||values.includes(v)))
      }
      return a
    }
    const group=expr(0)
    if(group&&i===tokens.length)return group
  }
  // Keep strings opaque and retain UTF-16 offsets for Monaco and JSONC edits.
  // Never evaluate a project expression. Unsupported syntax stays untouched.
  function molangTokens(value){
    if(typeof value!=='string'||value.length>8192)return null
    const tokens=[]
    const pattern=/\s+|(?:q|query)\.block_state\s*\(\s*(['"])([\w.:-]+)\1\s*\)|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|-?\d+(?:\.\d+)?|[\w.]+|==|!=|<=|>=|&&|\|\||[^\s]/gi
    for(const m of value.matchAll(pattern)){
      const raw=m[0]
      if(/^\s/.test(raw))continue
      if(raw==="'"||raw==='"')return null
      tokens.push({raw,name:m[2],start:m.index})
    }
    return tokens
  }
  function blockStateReferences(value){
    const tokens=molangTokens(value)
    return tokens&&[...new Set(tokens.map(t=>t.name).filter(Boolean))]
  }
  // Read outwards from an equality operator, accepting only a single atom
  // inside matching parentheses. Arithmetic and computed operands are skipped.
  function operand(tokens,index,step,editing){
    const open=step===1?'(':')',close=step===1?')':'('
    let i=index+step,depth=0
    while(tokens[i]?.raw===open){i+=step;depth++}
    const token=tokens[i]
    if(!token)return
    i+=step
    while(depth--){
      if(editing&&step===1&&!tokens[i])break
      if(tokens[i]?.raw!==close)return
      i+=step
    }
    if(!tokens[i]||[close,'&&','||'].includes(tokens[i].raw))return token
  }
  function* comparisons(tokens,editing=false){
    if(!tokens)return
    for(const [index,op] of tokens.entries()){
      if(op.raw!=='=='&&op.raw!=='!=')continue
      const left=operand(tokens,index,-1,editing),right=operand(tokens,index,1,editing)
      if(!left||!right)continue
      const [query,literal]=left.name?[left,right]:[right,left]
      if(!query.name||literal.name)continue
      const {raw,start}=literal
      if(!/^(['"]).*\1$|^-?\d+(?:\.\d+)?$|^(?:true|false)$/i.test(raw))continue
      yield {name:query.name,raw,start}
    }
  }
  function placementValues(doc,prefix,target,suffix='') {
    if(typeof prefix!=='string'||typeof suffix!=='string'||prefix.length+suffix.length>=8192)return []
    const match=Array.from(comparisons(molangTokens(prefix+'0'+suffix),true)).find(x=>x.start===prefix.length)
    if(!match)return []
    const description=doc?.['minecraft:block']?.description
    const {version}=context(doc,{target})
    if(!version||compare(version,contract.placement)<0||object(description?.traits?.[multi]))return []
    if(match.name===sixteen&&compare(version,contract.sixteenWay)<0)return []
    if((match.name==='minecraft:corner'||match.name.startsWith('minecraft:connection_'))&&
      compare(version,contract.connectionsStable)<0)return []
    const values=blockDomains(description).get(match.name)
    return values?.length<=16&&values.every(v=>typeof v!=='string'||/^[\w.:-]+$/.test(v))?values.map(stateLiteral):[]
  }
  function inspectPlacement(body,rules,add,invalid,cannotLoad,certain,issues,experiments,project) {
    const root='minecraft:block',description=body.description,traits=description?.traits
    const tp=[root,'description','traits'],gpath=[root,'components',geom,visual]
    const multiActive=rules.multiBlock&&object(traits?.[multi])
    const wrong=new Set(),missing=new Set(),declared=placementStates(traits,direction)
    const url=blockURL+'traits/',versionURL='https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.40'
    const actual=tr('Review this placement setting.','Revisa este ajuste de colocación.')
    const only=tr('Keep only minecraft:cardinal_direction in placement_direction. Review affected conditions before removing a state.',
      'Deja solo minecraft:cardinal_direction en placement_direction. Revisa las condiciones antes de quitar un estado.')
    const incompatible=tr('This setting cannot be combined with minecraft:multi_block.','Este ajuste no es compatible con minecraft:multi_block.')
    const issue=(code,path,id,message,solution,link,fix,example,severity='error')=>{
      add('block.placement.'+code,path,id,message,solution,undefined,severity,
        severity==='compatibility'?actual:invalid,cannotLoad,link)
      const it=issues.at(-1)
      if(fix&&certain)it.fix=fix
      if(example)it.placementExample=example
    }
    const nway=body.components?.[geom]?.[visual]
    if(!rules.placement&&(object(traits?.[position])||object(traits?.[direction])))issue('format',tp,'traits',
      tr('Placement traits became stable in 1.20.20.','Los rasgos de colocación son estables desde 1.20.20.'),
      tr('Check the target before changing the format.','Revisa el destino antes de cambiar el formato.'),
      url+'placement_position',null,null,'compatibility')
    if(!rules.sixteenWay&&(declared.includes(sixteen)||nway!==undefined)){
      const preview=rules.sixteenWayPreview
      issue('rotation_format',declared.includes(sixteen)?tp.concat(direction,'enabled_states'):gpath,
        declared.includes(sixteen)?sixteen:visual,preview?
          tr('N-way rotation was experimental in 1.26.30. Its orientation changed in 1.26.40.',
            'El giro era experimental en 1.26.30. Su orientación cambió en 1.26.40.'):
          tr('This format predates N-way rotation.','Este formato es anterior al giro en varias direcciones.'),
        (preview&&!experiments?.upcomingCreatorFeatures?tr('Upcoming Creator Features is off. ','Funciones de creación futuras desactivadas. '):'')+
          tr('Review a copy in 1.26.40 or later. Check the offset in Minecraft.','Prueba una copia en 1.26.40 o posterior. Revisa el desfase en Minecraft.'),
        versionURL,null,null,'compatibility')
    }
    for(const trait of [direction,position]){
      const fields=placementStates(traits,trait)
      for(const [i,name] of fields.entries()){
        const expected=placementFields.get(name)
        if(!expected||trait===expected||wrong.has(name))continue
        wrong.add(name)
        const path=tp.concat(trait,'enabled_states',i)
        const fix=rules.placement&&!multiActive&&(name!==sixteen||rules.sixteenWay)?
          {path:tp,enable:name,from:trait,trait:expected}:undefined
        issue('trait',path,name,name+tr(' is in the wrong placement trait.',' está en el rasgo de colocación equivocado.'),
          tr('Move this state to ','Mueve este estado a ')+expected+'.',url+expected.slice(10),fix,
          {[expected]:{enabled_states:[name]}})
      }
    }
    if(multiActive){
      const sample={[direction]:{enabled_states:[cardinal]}}
      for(const id of [position,'minecraft:connection'])if(own(traits,id))
        issue('multi_trait',tp.concat(id),id,id+' · '+incompatible,only,url+'multi_block',null,sample)
      if(declared.some(s=>s!==cardinal))issue('multi_direction',tp.concat(direction,'enabled_states'),direction,
        tr('Multi-block placement supports only cardinal directions.','Los bloques múltiples solo admiten direcciones cardinales.'),
        only,url+'multi_block',null,sample)
      if(nway!==undefined)issue('multi_visual',gpath,visual,visual+' · '+incompatible,
        tr('Keep the geometry without the visual rotation link.','Conserva la geometría sin el vínculo de giro visual.'),
        url+'multi_block',null,{[geom]:{identifier:body.components[geom].identifier}})
    }
    function requireState(name,path){
      if(missing.has(name)||wrong.has(name)||multiActive)return
      const trait=placementFields.get(name)
      if(!trait||placementStates(traits,trait).includes(name))return
      if(name===cardinal&&declared.includes('minecraft:corner_and_cardinal_direction'))return
      missing.add(name)
      const sample={[trait]:{enabled_states:[name]}}
      const fix=rules.placement&&(name!==sixteen||rules.sixteenWay)&&object(description)?
        {path:tp,enable:name,trait}:null
      issue('missing',path,name,name+tr(' is used but not enabled.',' se usa pero no está habilitado.'),
        tr('Enable it in ','Actívalo en ')+trait+'.',url+trait.slice(10),fix,sample)
    }
    if(object(nway))for(const axis of ['x','y','z']){
      if(nway[axis]===sixteen||nway[axis]===cardinal)requireState(nway[axis],gpath.concat(axis))
    }
    const domains=blockDomains(description),assignments=new Map()
    const statesPath=[root,'description','states']
    const guide=blockURL+'blockstatesandpermutations'
    const stable=rules.placement&&!rules.provisional&&certain
    const custom=text(description?.identifier)&&!/^minecraft:/.test(description.identifier)
    const uncertain=object(traits)&&Object.keys(traits).some(id=>![direction,position,multi,connection].includes(id))
    let budget=131072,exhausted=false
    function note(code,where,id,message,solution,severity='error',offset){
      add('block.placement.'+code,where,id,message,solution,undefined,severity,
        severity==='error'?invalid:message,severity==='error'?cannotLoad:stateText('compare'),guide)
      const row=issues.at(-1)
      if(offset!==undefined)row.literalOffset=offset
      if(code==='partial')row.incomplete=true
      return row
    }
    function partial(where,offset){
      if(project)note('partial',where,'condition',stateText('partial'),stateText('compare'),'warning',offset)
    }
    function traitVersion(trait,id,min,preview,enabled){
      if(!stable||compare(rules.version,min)>=0||enabled&&compare(rules.version,preview)>=0)return
      issue('format',tp.concat(trait),id,id+' · '+actual,
        tr('Review this feature with a file format of at least ','Comprueba esta función con un formato de archivo mínimo de ')+min+'.',
        url+trait.slice(10),null,null,'compatibility')
    }
    if(object(traits?.[connection]))traitVersion(connection,connection,contract.connectionsStable,
      contract.connections,experiments?.upcomingCreatorFeatures)
    if(declared.includes(corners))traitVersion(direction,corners,contract.connectionsStable,
      contract.connections,experiments?.enableGameTestFramework)
    if(object(traits?.[multi])){
      const horizontal=contract.directions.includes(traits[multi].direction)
      traitVersion(multi,multi,horizontal?'1.26.50':contract.multiBlock,'1.26.10',experiments?.upcomingCreatorFeatures)
    }
    if(stable&&description?.states!==undefined){
      if(!object(description.states))note('declaration',statesPath,'states',stateText('check'),stateText('domain'))
      else for(const [id,value] of Object.entries(description.states)){
        const domain=domains.get(id)
        if(Array.isArray(value)&&value.length>64||domain===null){partial(statesPath.concat(id));continue}
        if(domain===undefined||!tag.test(id))note('declaration',statesPath.concat(id),id,id+' · '+stateText('check'),stateText('domain'))
      }
    }
    for(const trait of [direction,position,connection,multi]){
      if(!stable||!object(traits)||!own(traits,trait))continue
      const enabled=placementStates(traits,trait)
      const choices=trait===connection?[connections]:trait===multi?[part]:
        [...placementFields].filter(([,parent])=>parent===trait).map(([id])=>id)
      const allowed=stateText('allowed')+' · '+choices.join(', ')
      const where=tp.concat(trait,'enabled_states')
      if(!enabled.length)note('declaration',where,trait,trait+' · '+stateText('check'),allowed)
      const seen=new Set()
      for(const [index,id] of enabled.entries()){
        if((direction===trait||position===trait)&&wrong.has(id))continue
        if(!choices.includes(id)||seen.has(id)){
          // An unknown field may be a newer extension. Keep it visible, but
          // only fail definite shape errors, duplicate entries and typos.
          const severity=!text(id)||seen.has(id)||nearName(id,new Set(choices))?'error':'compatibility'
          note('declaration',where.concat(index),text(id)?id:trait,
            (text(id)?id:trait)+' · '+stateText('check'),allowed,severity)
        }
        seen.add(id)
      }
    }
    function inspectCondition(value,where,permutation){
      if(exhausted||typeof value!=='string')return
      budget-=value.length
      if(budget<0){exhausted=true;partial(where);return}
      const tokens=molangTokens(value)
      if(!tokens){partial(where);return}
      let bad=false,depth=0
      const startCount=issues.length
      for(const [i,t] of tokens.entries()){
        if(t.raw==='(')depth++
        if(t.raw===')'&&--depth<0){bad=true;break}
        if(t.name){
          const id=t.name
          if(placementFields.has(id)&&id!==corners){
            requireState(id,where)
            continue
          }
          if(domains.has(id)||!rules.placement)continue
          const hint=nearName(id,domains)
          const confirmed=stable&&custom&&!uncertain&&(hint||!id.startsWith('minecraft:'))
          const row=note('state',where,id,id+' · '+stateText('unknown'),
            stateText('check')+(hint?' · '+hint:''),confirmed?'error':'compatibility',
            t.start+t.raw.search(/['"]/)+1)
          if(!confirmed)row.incomplete=true
          continue
        }
        const call=/^(?:q|query)\.(\w+)$/i.exec(t.raw)?.[1].toLowerCase()
        if(!call)continue
        if(call==='block_state'){
          if(tokens[i+1]?.raw==='('&&tokens[i+2]?.raw!==')'&&tokens[i+2]&&
            !(/^['"]/.test(tokens[i+2].raw)&&[',',')'].includes(tokens[i+3]?.raw))){
            partial(where,t.start)
            continue
          }
        }else if(call==='block_property'||call==='has_block_state'||call==='has_block_property')continue
        else if(call!=='block'&&!nearName(call,new Set(['block_state']))){
          if(permutation&&stable){
            const row=note('query',where,t.raw,t.raw+' · '+stateText('query'),
              stateText('check')+' · q.block_state(…)', 'compatibility',t.start)
            row.incomplete=true
          }
          continue
        }
        note('query',where,t.raw,t.raw+' · '+stateText('query'),
          stateText('check')+' · q.block_state(…)',stable?'error':'compatibility',t.start)
      }
      if(bad||depth!==0||/^(==|!=|&&|\|\||[<>]=?)$/.test(tokens.at(-1)?.raw)){
        note('query',where,'condition',stateText('query'),stateText('compare'),stable?'error':'compatibility')
        return
      }
      for(const {name,raw,start} of comparisons(tokens)){
        const domain=domains.get(name)
        if(name!==half&&name!==sixteen){
          if(!domain||!domain.every(x=>typeof x!=='string'||x.length<256))continue
          const v=literal({raw})
          if(v===undefined||domain.some(x=>sameScalar(x,v)))continue
          note('domain',where,name,stateText('value')+' · '+name+' · '+raw.slice(0,72),
            stateText('allowed')+' · '+domain.map(stateLiteral).join(', '),stable?'error':'compatibility',start)
          continue
        }
        const s=/^['"]/.test(raw)?raw.slice(1,-1):undefined
        if(name===half&&(s==='top'||s==='bottom'))continue
        if(name===sixteen&&s===undefined&&Number.isInteger(+raw)&&+raw>=0&&+raw<16)continue
        const replacement=name===half?(s==='upper'?"'top'":s==='lower'?"'bottom'":null):
          /^(?:[0-9]|1[0-5])$/.test(s)?s:null
        const fix=replacement?{path:where,start,raw,replacement}:null
        issue('value',where,name,tr('Invalid placement value ','Valor de colocación no válido ')+raw.slice(0,72)+' · '+name,
          name===half?tr("Use 'top' or 'bottom' in quotes.","Usa 'top' o 'bottom' entre comillas."):
          tr('Use an integer from 0 to 15 without quotes.','Usa un entero de 0 a 15 sin comillas.'),
          name===half?url+'placement_position':versionURL,fix,
          {condition:"q.block_state('"+name+"') == "+(replacement??(name===half?"'top'":'0'))})
        issues.at(-1).literalOffset=start
      }
      if(!stable||!permutation||startCount!==issues.length)return
      if(tokens.length===1&&scalar(literal(tokens[0]))===0){
        note('unreachable',where,'condition',stateText('impossible'),stateText('compare'),'warning')
        return
      }
      const group=conditionSet(tokens,domains)
      if(!group)return
      for(const [id,values] of group)if(!values.length){
        note('unreachable',where,id,id+' · '+stateText('impossible'),stateText('compare'),'warning')
        return
      }
      // Only compare equivalent conditions. A more specific later override,
      // or a missing permutation that uses the default, is legitimate.
      if(!object(permutation.components))return
      const key=JSON.stringify([...group].sort(([a],[b])=>a<b?-1:a>b?1:0)
        .map(([id,values])=>[id,values.map(v=>domains.get(id).indexOf(v))]))
      if(!assignments.has(key))assignments.set(key,new Map())
      const fields=assignments.get(key)
      for(const [id,next] of Object.entries(permutation.components)){
        const prior=fields.get(id)
        if(prior&&prior.value!==next&&[prior.value,next].every(v=>v===null||typeof v!=='object'))
          note('conflict',where,id,id+' · '+stateText('overlap'),stateText('compare')+' · permutations['+prior.index+']','warning')
        fields.set(id,{index:where[2],value:next})
      }
    }
    function visibility(components,path){
      const bones=components?.[geom]?.bone_visibility
      if(object(bones))for(const [bone,value] of Object.entries(bones))
        inspectCondition(value,path.concat(geom,'bone_visibility',bone))
    }
    visibility(body.components,[root,'components'])
    if(!Array.isArray(body.permutations))return
    for(const [i,p] of body.permutations.entries()){
      const path=[root,'permutations',i],g=p?.components?.[geom]
      if(object(g)&&own(g,visual)){
        const fix=object(nway)&&object(g[visual])&&Object.keys(g[visual]).length>0&&
          Object.keys(g[visual]).every(k=>own(nway,k)&&g[visual][k]===nway[k])?
          {path:path.concat('components',geom,visual),remove:true}:null
        issue('permutation',path.concat('components',geom,visual),visual,
          tr('The visual rotation link is inside a permutation.','El vínculo de giro visual está dentro de una permutación.'),
          tr('Set the rotation once on the base geometry. Review shared shapes first.',
            'Configura el giro una sola vez en la geometría base. Revisa primero los modelos compartidos.'),
          componentURL(geom),fix,{components:{[geom]:{identifier:body.components?.[geom]?.identifier,[visual]:nway??g[visual]}}})
      }
      const where=path.concat('condition')
      if(object(p)){
        if(project&&stable&&!text(p.condition))note('query',where,'condition',stateText('query'),stateText('compare'))
        else inspectCondition(p.condition,where,p)
        visibility(p.components,path.concat('components'))
      }
    }
  }
  function inspect(doc, opts = {}) {
    const issues = []
    if (!object(doc)) return issues
    const kind = ['block','entity','item','biome'].find(k => object(doc['minecraft:'+k]))
    if (!kind) return issues
    const root = 'minecraft:'+kind
    const body = doc[root]
    const ctx = context(doc, opts)
    const {version, provisional, stable} = ctx
    if (!version) return issues
    const certain = !provisional && !!(ctx.declared || triple(opts.formatVersion))
    const at = key => compare(version, contract[key]) >= 0
    const current = kind === 'block' ? contract.blockTags : kind === 'entity' ? contract.timer : contract[kind+'Tags']
    const cannotLoad = tr('Minecraft may skip this component or fail to load the file.',
      'Minecraft podría omitir el componente o no cargar el archivo.')
    const unsupported = tr('The file uses a structure from a different format.',
      'La estructura pertenece a otro formato de archivo.')
    const invalid = tr('This property has an invalid value or type.',
      'El valor o el tipo de esta propiedad no es válido.')
    function add(code, path, component, message, solution, value, severity='error', cause=unsupported,
                 consequence=cannotLoad, url=kind === 'block' ? tagsURL : notes) {
      if (!certain && severity === 'error') severity = 'compatibility'
      const issue = {code, severity, path, component, version, message, cause, consequence, solution, url}
      if (value !== undefined && certain) issue.fix = {path, value}
      issues.push(issue)
    }
    if (provisional && !opts.skipFutureWarning) add('bedrock.future', ['format_version'], root,
      tr('Compatibility is provisional for ','Compatibilidad provisional para ')+version+'.',
      tr('Check for new definitions and test the project in Minecraft.',
        'Busca nuevas definiciones y prueba el proyecto en Minecraft.'), undefined, 'compatibility',
      tr('The most recent reviewed target is ','La versión revisada más reciente es ')+stable+'.',
      tr('Suggestions may omit newer features.', 'Las sugerencias podrían omitir funciones nuevas.'),
      'https://learn.microsoft.com/en-us/minecraft/creator/')
    const rules=kind==='block' && blockRules(version,opts.experiments)
    const needsObject=tr('Use an object with named properties.', 'Usa un objeto con propiedades con nombre.')
    const needsString=tr('Use a non-empty name in quotes.', 'Escribe un nombre entre comillas.')
    const needsBool=tr('Use true or false without quotes.', 'Escribe true o false sin comillas.')
    function field(path,id,solution,code='block.field',severity='error'){
      const name=path.at(-1)
      add(code,path,id,tr('Check the value of ','Revisa el valor de ')+name+'.',solution,
        undefined,severity,invalid,cannotLoad,id.startsWith('minecraft:')&&id!==root?componentURL(id):tagsURL)
    }
    function gate(path,id,minimum){
      if (compare(version,minimum)<0) field(path,id,
        tr('Review this feature with a file format of at least ','Comprueba esta función con un formato de archivo mínimo de ')+minimum+'.',
        'block.version','compatibility')
    }
    if (rules) {
      inspectPlacement(body,rules,add,invalid,cannotLoad,certain,issues,opts.experiments,opts.platform)
      const d=body.description, category=d?.menu_category, prefix=[root,'description','menu_category']
      if (object(d)&&own(d,'identifier') && !(text(d.identifier)&&tag.test(d.identifier)))
        field([root,'description','identifier'],root,tr('Use namespace:name, for example dr:wood.', 'Usa espacio:nombre, por ejemplo dr:wood.'),'block.identifier')
      if (rules.strictBlocks && category!==undefined) {
        if (!object(category)) field(prefix,root,needsObject)
        else for (const name of ['category','group']) if ((name==='category'||own(category,name))&&!text(category[name]))
          field(prefix.concat(name),root,needsString)
      }
      if (own(body,'components')&&!object(body.components)) field([root,'components'],root,needsObject)
      if (own(body,'permutations')&&!Array.isArray(body.permutations))
        field([root,'permutations'],root,tr('Use a list of conditions and components.', 'Usa una lista de condiciones y componentes.'))
      for (const id of [geom,mat,mining,redstone]) if (own(body,id))
        field([root,id],id,tr('Place this inside components.', 'Coloca esta propiedad dentro de components.'),'block.location')
    }
    function checkMaterials(value,path){
      if (!object(value)) return field(path,mat,needsObject,'block.material.shape')
      const faces=Object.keys(value)
      if (!faces.length || faces.length>contract.materialLimit) field(path,mat,
        tr('Define between 1 and 64 materials.', 'Define entre 1 y 64 materiales.'),'block.material.count')
      for (const face of faces) {
        const p=path.concat(face), material=value[face]
        if (text(material)) {
          const seen=new Set([face])
          let next=material
          while (text(next)&&own(value,next)&&!seen.has(next)&&seen.size<=contract.materialLimit) {
            seen.add(next)
            next=value[next]
          }
          if (!object(next)) field(p,mat,tr('Reference an existing material without a loop.',
            'Usa el nombre de un material existente sin formar un ciclo.'),'block.material.reference')
          continue
        }
        if (!object(material)) {field(p,mat,needsObject,'block.material.shape');continue}
        for (const k of ['face_dimming','isotropic','alpha_masked_tint'])
          if (own(material,k)&&typeof material[k]!=='boolean') field(p.concat(k),mat,needsBool)
        if (own(material,'texture')&&!text(material.texture)) field(p.concat('texture'),mat,needsString)
        if (own(material,'render_method')&&!rules.renderMethods.includes(material.render_method))
          field(p.concat('render_method'),mat,tr('Choose one of ', 'Elige una opción entre ')+rules.renderMethods.join(', ')+'.','block.material.render')
        for (const k of ['isotropic','tint_method']) if (own(material,k)) gate(p.concat(k),mat,contract.pair)
        if (!own(material,'ambient_occlusion')) continue
        const v=material.ambient_occlusion,{types,min,max}=rules.ao
        if (types.includes(typeof v)&&(typeof v==='boolean'||(numeric(v)&&v>=min&&v<=max))) continue
        const optional=rules.experimentalAO&&!rules.mixedAO&&numeric(v)&&v>=min&&v<=max
        const number=tr('Choose a shadow intensity from 0.0 to 10.0. The default is 1.0.',
          'Elige una intensidad de sombras entre 0.0 y 10.0. El valor predeterminado es 1.0.')
        const suggestion=rules.numericAO?number:rules.mixedAO?tr('Use a boolean or a number from 0 to 10.',
          'Usa un booleano o un número entre 0 y 10.'):optional?tr('Enable Upcoming Creator Features or use a boolean.',
          'Activa las funciones experimentales para creadores o usa un booleano.'):needsBool
        add('block.material.ao',p.concat('ambient_occlusion'),mat,
          tr('Check shadow intensity on material ', 'Revisa la intensidad de las sombras del material ')+face+' (ambient_occlusion).',
          suggestion,rules.numericAO&&v===true?contract.ao.default:undefined,optional?'compatibility':'error',
          rules.numericAO?tr('This format requires a number for shadow intensity.', 'Este formato requiere un número para la intensidad de las sombras.'):invalid,
          cannotLoad,componentURL(mat))
      }
    }
    function visuals(components,base) {
      // A permutation replaces an entire component. Never require a local
      // duplicate of the other component when the base already supplies it.
      const parent=base[1]==='permutations'&&object(body.components)?body.components:{}
      const localG=own(components,geom),localM=own(components,mat)
      const hasG=localG||own(parent,geom),hasM=localM||own(parent,mat)
      if (rules.pair && hasG!==hasM && (localG||localM) && !own(parent,geom)&&!own(parent,mat)) {
        const missing=hasG?mat:geom,present=hasG?geom:mat
        add('block.pair',base.concat(present),missing,hasG?
          tr('This geometry needs a material to display its texture.', 'Esta geometría necesita un material para mostrar su textura.'):
          tr('This material needs a block geometry.', 'Este material necesita una geometría de bloque.'),
          hasG?tr('Add minecraft:material_instances using a verified terrain texture.',
            'Añade minecraft:material_instances con una textura de terreno verificada.'):
            tr('Choose a geometry. For a cube use minecraft:geometry.full_block.',
            'Elige una geometría. Para un cubo usa minecraft:geometry.full_block.'),undefined,'error',
          tr('Since 1.21.80 these components work together. A blocks.json texture cannot replace either one.',
            'Desde 1.21.80 estos componentes van juntos. Una textura de blocks.json no reemplaza ninguno.'),
          tr('Minecraft may reject the block.', 'Minecraft podría rechazar el bloque.'),componentURL(mat))
      }
      if (localM) {
        gate(base.concat(mat),mat,contract.visuals)
        checkMaterials(components[mat],base.concat(mat))
      }
      for (const key of ['minecraft:item_visual','minecraft:embedded_visual']) {
        const visual=components[key]
        if (object(visual)&&own(visual,'material_instances'))
          checkMaterials(visual.material_instances,base.concat(key,'material_instances'))
      }
      if (!localG) return
      const v=components[geom],p=base.concat(geom)
      gate(p,geom,contract.visuals)
      if (!object(v)) {if (!text(v)) field(p,geom,needsString,'block.geometry');return}
      if (!text(v.identifier)) field(p.concat('identifier'),geom,needsString,'block.geometry')
      for (const [name,min] of [['culling',contract.culling],['culling_shape',contract.cullingShape]]) if (own(v,name)) {
        gate(p.concat(name),geom,min)
        if (!text(v[name])) field(p.concat(name),geom,needsString)
      }
      if (rules.strictBlocks && text(v.culling_shape)) {
        const shape=v.culling_shape
        if (shape.startsWith('minecraft:')?!['minecraft:empty','minecraft:unit_cube'].includes(shape):
          !/^[a-z0-9](?:[^\s]*[a-z0-9])?$/i.test(shape))
          field(p.concat('culling_shape'),geom,tr('Use minecraft:empty, minecraft:unit_cube or a custom voxel shape.',
            'Usa minecraft:empty, minecraft:unit_cube o una forma de vóxel propia.'))
        if (!text(v.culling)||v.identifier==='minecraft:geometry.full_block')
          field(p.concat('culling_shape'),geom,tr('Custom shapes need culling rules and a geometry other than full_block.',
            'Las formas personalizadas necesitan reglas de oclusión y una geometría distinta a full_block.'),'block.culling.ignored','warning')
      }
    }
    function checkBlock(components,base) {
      visuals(components,base)
      if (certain&&rules.strictBlocks) for(const id of Object.keys(components))
        if(id.startsWith('minecraft:')&&!componentNames.has(id)&&
          !globalThis.SuperiorDefinitions?.current?.components?.some(c=>c.kind==='block'&&c.id===id))
          add('block.unknown',base.concat(id),id,tr('Unrecognized block component.','Componente de bloque sin reconocer.'),
            tr('Check spelling and installed definitions before changing the component.',
               'Comprueba la ortografía y las definiciones instaladas antes de cambiar el componente.'),
            undefined,'compatibility',tr('The reviewed indexes do not list this name.',
              'Este nombre no aparece en los índices revisados.'),cannotLoad,blockURL+'blockcomponentslist')
      if (own(components,redstone)) {
        const p=base.concat(redstone),v=components[redstone]
        gate(p,redstone,contract.redstone)
        if (!object(v)) field(p,redstone,needsObject)
        else for (const k of ['redstone_conductor','allows_wire_to_step_down']) if (own(v,k)&&typeof v[k]!=='boolean')
          field(p.concat(k),redstone,needsBool)
      }
      const fire='minecraft:flammable',f=components[fire]
      if (object(f)&&own(f,'lava_flammable')) {
        const p=base.concat(fire,'lava_flammable')
        gate(p,fire,contract.lavaFlammable)
        if (!['always','never'].includes(f.lava_flammable)) field(p,fire,tr('Choose always or never.', 'Elige always o never.'))
      }
      const speed=components[mining],mp=base.concat(mining)
      if (object(speed)) {
        if (rules.miningTicks&&own(speed,'seconds_to_destroy'))
          field(mp.concat('seconds_to_destroy'),mining,
            tr('Review base_time_to_destroy in server ticks. One second normally equals 20 ticks.',
              'Revisa base_time_to_destroy en ticks del servidor. Un segundo suele equivaler a 20 ticks.'),'block.mining.renamed')
        if (!rules.miningTicks&&own(speed,'base_time_to_destroy')) gate(mp.concat('base_time_to_destroy'),mining,contract.miningTicks)
        if (own(speed,rules.miningField)&&!numeric(speed[rules.miningField]))
          field(mp.concat(rules.miningField),mining,tr('Enter a number.', 'Escribe un número.'))
        if (own(speed,'item_specific_speeds')) {
          const p=mp.concat('item_specific_speeds')
          gate(p,mining,contract.itemSpeeds)
          const hint=tr('Use a list of items with a numeric destroy_speed.', 'Usa una lista de objetos con un valor numérico en destroy_speed.')
          if (!Array.isArray(speed.item_specific_speeds)) field(p,mining,hint)
          else speed.item_specific_speeds.forEach((s,i)=>{
            if (!(object(s)&&(text(s.item)||object(s.item))&&numeric(s.destroy_speed))) field(p.concat(i),mining,hint)
          })
        }
      } else if (own(components,mining)&&typeof speed!=='boolean') field(mp,mining,needsObject)
      if (rules.strictBlocks) {
        for (const id of ['minecraft:light_emission','minecraft:light_dampening']) if (own(components,id)&&
          !(Number.isInteger(components[id])&&components[id]>=0&&components[id]<=15))
          field(base.concat(id),id,tr('Use a whole number from 0 to 15.', 'Usa un número entero de 0 a 15.'))
        const pot='minecraft:flower_pottable'
        if (base[1]==='permutations'&&own(components,pot))
          field(base.concat(pot),pot,tr('Use only in base components.', 'Usa solo en los componentes base.'),'block.location')
        if (object(components['minecraft:block_entity']?.container)&&own(components,'minecraft:crafting_table'))
          field(base.concat('minecraft:block_entity','container'),'minecraft:block_entity',
            tr('A container cannot also be a crafting table.', 'Un contenedor no puede ser también una mesa de trabajo.'),'block.conflict')
      }
      const rule='minecraft:connection_rule', playlist='minecraft:jukebox_playlist_source'
      const entity='minecraft:block_entity', box='minecraft:collision_box'
      if (at('blockEntity') && own(components,entity) && base[1]==='permutations') {
        add('block.entity.location',[...base,entity],entity,
          tr('A block entity belongs in the base components.', 'La entidad del bloque debe ir en los componentes de base.'),
          tr('Review the base block before moving this component out of the permutation.',
            'Revisa el bloque de base antes de mover el componente fuera de la permutación.'),
          undefined,'error',invalid,cannotLoad,
          'https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.30?view=minecraft-bedrock-stable')
      }
      if (at('cornerBoxes') && Array.isArray(components[box])) {
        const boxes=components[box]
        if (!boxes.length || boxes.length>32) add('block.box.count',[...base,box],box,
          tr('Check the number of collision boxes.', 'Revisa la cantidad de cajas de colisión.'),
          tr('Use 1 to 32 boxes.', 'Usa de 1 a 32 cajas.'), undefined,'error',invalid,cannotLoad,latest)
        boxes.forEach((b,i)=>{
          const path=[...base,box,i]
          if (!object(b) || !Object.keys(b).length)
            return add('block.box.empty',path,box,tr('An empty collision box is invalid.', 'La caja de colisión está vacía.'),
              tr('Set the corners with min and max.', 'Define las esquinas con min y max.'),undefined,'error',invalid,cannotLoad,latest)
          if (own(b,'origin') || own(b,'size'))
            add('block.box.legacy',path,box,
              tr('This box uses deprecated coordinates.', 'La caja usa coordenadas obsoletas.'),
              tr('Review the box in the new coordinate system before switching to min and max.',
                'Revisa la caja en el nuevo sistema de coordenadas antes de usar min y max.'),
              undefined,'deprecated',unsupported,tr('The collision area may change.', 'El área de colisión podría cambiar.'),latest)
          for (const key of ['min','max']) if (own(b,key) && !(Array.isArray(b[key]) && b[key].length===3 &&
              b[key].every((v,j)=>numeric(v) && v>=0 && v<=contract.bounds[j])))
            add('block.box.corner',[...path,key],box,tr('Check this collision corner.', 'Revisa esta esquina de colisión.'),
              tr('Use three numbers between [0,0,0] and [16,24,16].', 'Usa tres números entre [0,0,0] y [16,24,16].'),
              undefined,'error',invalid,cannotLoad,latest)
        })
      }
      if (at('cornerBoxes') && typeof components[box]==='string' && object(opts.experiments) &&
          !opts.experiments.experimentalVoxelShapeFeatures)
        add('block.box.voxel',[...base,box],box,tr('Check the Voxel Shapes experiment.', 'Revisa el experimento de formas de vóxel.'),
          tr('Check the world settings or use a box list.', 'Comprueba las opciones del mundo o usa una lista de cajas.'),
          undefined,'compatibility',tr('The project does not declare this experiment.', 'El proyecto no declara este experimento.'),cannotLoad,latest)
      const directions=components[rule]?.enabled_directions
      if (at('connections') && directions !== undefined &&
          !(Array.isArray(directions) && directions.every(d => contract.directions.includes(d)))) {
        add('block.connections',[...base,rule,'enabled_directions'],rule,
          tr('Connection directions must be a list.', 'Las direcciones de conexión deben estar en una lista.'),
          tr('Choose directions from ', 'Elige direcciones entre ')+contract.directions.join(', ')+'.',
          contract.directions.includes(directions) ? [directions] : undefined,
          'error',invalid,cannotLoad,connectionURL)
      }
      if (object(opts.experiments) && !opts.experiments.upcomingCreatorFeatures) {
        for (const [name, experimental,url] of [
          [rule,at('connections') && !at('connectionsStable'),connectionURL],
          [playlist,at('jukebox') && !provisional,
            'https://learn.microsoft.com/en-us/minecraft/creator/documents/update1.26.70']
        ]) if (experimental && own(components,name))
          add('block.experiment',[...base,name],name,
            tr('Check Upcoming Creator Features.', 'Revisa las funciones experimentales para creadores.'),
            tr('Check the world settings or choose a stable component.',
              'Comprueba las opciones del mundo o elige un componente estable.'),undefined,'compatibility',
            tr('The project does not declare this experiment.',
              'El proyecto no declara este experimento.'),cannotLoad,url)
      }
    }
    function tags(components, base) {
      const key = 'minecraft:tags'
      if (kind === 'block' && ctx.blockTags) {
        for (const id of Object.keys(components)) if (id.startsWith('tag:')) {
          add('block.tags.legacy', [...base,id], id,
            tr('This standalone block tag is no longer supported.', 'La etiqueta suelta ya no es compatible.'),
            tr('Move the name without the tag: prefix into the minecraft:tags list. Include the namespace.',
              'Mueve el nombre sin el prefijo tag: a la lista minecraft:tags. Incluye el espacio de nombres.'))
        }
      }
      if (!own(components,key)) return
      const value = components[key], path = [...base,key]
      if (kind === 'block') {
        if (!ctx.blockTags) {
          add('block.tags.version',path,key,
            tr('This format predates minecraft:tags for blocks.','Este formato es anterior a minecraft:tags para bloques.'),
            tr('Use legacy tag: keys or review an upgrade to ','Usa claves tag: antiguas o revisa una migración a ')+current+'.',
            undefined,'compatibility')
          return
        }
        if (!Array.isArray(value)) {
          const safe = object(value) && Object.keys(value).length === 1 &&
            Array.isArray(value.tags) && value.tags.every(x => typeof x === 'string' && tag.test(x))
          add('block.tags.shape',path,key,
            tr('Block tags must be a list, without the extra object.',
              'Las etiquetas del bloque deben ir en una lista sin el objeto adicional.'),
            tr('Use a list such as ["dr:wood"]. Keep each namespace.', 'Usa una lista como ["dr:wood"]. Conserva los espacios de nombres.'),
            safe ? tagsFor(kind,value.tags,version) : undefined)
        } else value.forEach((v,i) => {
          if (typeof v !== 'string' || !tag.test(v)) add('block.tags.id',[...path,i],key,
            tr('A block tag needs a namespace and a name.', 'Faltan el espacio de nombres o el nombre de una etiqueta.'),
            tr('Use namespace:name, for example dr:wood.', 'Usa espacio:nombre, por ejemplo dr:wood.'), undefined,'error',invalid)
        })
      } else if (at(kind+'Tags') && (!object(value) || !Array.isArray(value.tags) ||
          !value.tags.every(v => typeof v === 'string'))) {
        const safe = Array.isArray(value) && value.every(v => typeof v === 'string' && v.length)
        add(kind+'.tags.shape',path,key,
          tr('Item and biome tags need an object containing a tags list.',
            'Los objetos y biomas necesitan un objeto que contenga la lista tags.'),
          tr('Put the list inside {"tags":[…]}.','Coloca la lista dentro de {"tags":[…]}.'),
          safe ? tagsFor(kind,value,version) : undefined,'error',invalid,cannotLoad,
          'https://github.com/Mojang/bedrock-samples/tree/v1.26.70.3/metadata/json_schemas/server/'+kind)
      }
    }
    function timer(t, base) {
      const key = 'minecraft:timer'
      const fail = (code, tail, msg, solution, fix, level='error', cause=invalid) =>
        add('timer.'+code,[...base,...tail],key,msg,solution,fix,level,cause,cannotLoad,
            code === 'time' ? notes : timerURL)
      if (!object(t)) return fail('shape',[],tr('A timer needs an object.','El temporizador necesita un objeto.'),
        tr('Set time and time_down_event inside the timer.', 'Define time y time_down_event dentro del temporizador.'))
      const choices = own(t,'random_time_choices')
      if (choices && own(t,'time')) fail('conflict',['random_time_choices'],
        tr('This timer has two incompatible time sources.', 'El temporizador tiene dos fuentes de tiempo incompatibles.'),
        tr('Keep time or random_time_choices, whichever matches your intent.',
          'Conserva time o random_time_choices según lo que quieras conseguir.'))
      if (choices && (!Array.isArray(t.random_time_choices) ||
          !t.random_time_choices.every(c => object(c) && (!own(c,'value') || numeric(c.value)) &&
            (!own(c,'weight') || Number.isInteger(c.weight))))) {
        fail('choices',['random_time_choices'],tr('Check the list of weighted times.', 'Revisa la lista de tiempos ponderados.'),
          tr('Use objects with a numeric value and an optional integer weight.',
            'Usa objetos con value numérico y weight entero opcional.'))
      }
      if (own(t,'random_interval')) fail('alias',['random_interval'],
        tr('This spelling is from an older timer definition.', 'Este nombre procede de una definición antigua.'),
        tr('Check the value and use randomInterval.', 'Revisa el valor y usa randomInterval.'),undefined,'deprecated',unsupported)
      for (const field of ['randomInterval','looping']) if (own(t,field) && typeof t[field] !== 'boolean')
        fail('boolean',[field],tr('A timer switch expects a boolean.', 'La opción del temporizador debe ser booleana.'),
          tr('Use true or false without quotes.', 'Escribe true o false sin comillas.'))
      const e = t.time_down_event
      if (own(t,'time_down_event') && !(typeof e === 'string' ||
          object(e) && (!own(e,'event') || typeof e.event === 'string'))) {
        fail('event',['time_down_event'],tr('The timer event has an invalid structure.', 'La estructura del evento del temporizador no es válida.'),
          tr('Use an event ID or an object with event and target.', 'Usa un ID de evento o un objeto con event y target.'))
      }
      if (!own(t,'time') || numeric(t.time)) return
      const x = t.time
      if (isRange(x,numeric)) {
        if (x.min > x.max) fail('order',['time'],
          tr('The minimum exceeds the maximum.', 'El mínimo supera al máximo.'),
          tr('Check the order of the times in seconds.', 'Revisa el orden de los tiempos en segundos.'),undefined,'warning')
        return
      }
      const pair = !choices && Array.isArray(x) && x.length === 2 && x.every(numeric) && x[0] <= x[1]
      fail('time',['time'],tr('Timer ranges need min and max in this format.',
        'Los intervalos del temporizador necesitan min y max en este formato.'),
        tr('Use {"min":2,"max":5} for a range, or a number for fixed seconds.',
          'Usa {"min":2,"max":5} para un intervalo o un número para segundos fijos.'),
        pair ? timerRange(...x,version) : undefined,'error',unsupported)
    }
    function isRange(v, check) {
      return object(v) && Object.keys(v).length === 2 && check(v.min) && check(v.max)
    }
    function strict(name, c, base) {
      if (!object(c)) return
      function fail(code, tail, message, solution, value) {
        add(code,[...base,...tail],name,message,solution,value)
      }
      const arrayMessage = tr('This property now needs a list.', 'Ahora esta propiedad requiere una lista.')
      const wrap = tr('Keep the value as the only entry in a list.', 'Conserva el valor como único elemento de una lista.')
      const outOfRange = tr('The value is outside the allowed range.', 'El valor está fuera del intervalo permitido.')
      if (name === 'minecraft:attack' && own(c,'damage') && !numeric(c.damage) && !isRange(c.damage,numeric)) {
        const x = c.damage
        const pair = object(x) && Object.keys(x).length === 2 ? [x.range_min,x.range_max] : x
        fail('attack.damage',['damage'],tr('This damage range uses an older structure.',
          'Este intervalo de daño usa una estructura antigua.'),
          tr('Use a number or an object with min and max.', 'Usa un número o un objeto con min y max.'),
          Array.isArray(pair) && pair.length === 2 && pair.every(numeric) && pair[0] <= pair[1] ?
            {min:pair[0],max:pair[1]} : undefined)
      }
      if (name === 'minecraft:economy_trade_table') for (const key of contract.discounts)
        if (own(c,key) && !isRange(c[key], Number.isInteger))
          fail('trade.discount',[key],tr('This discount needs an integer range.', 'El descuento necesita un intervalo de enteros.'),
            tr('Review both discount values and specify min and max.', 'Revisa ambos descuentos y especifica min y max.'))
      if (name === 'minecraft:transformation') {
        for (const key of contract.sounds) if (own(c,key) && !(Array.isArray(c[key]) &&
            c[key].every(x=>typeof x === 'string'))) {
          const single = typeof c[key] === 'string' && c[key].length
          fail('transformation.sounds',[key],arrayMessage,single ? wrap :
            tr('Use a list of sound names.', 'Usa una lista de nombres de sonido.'),single ? [c[key]] : undefined)
        }
        const d = c.delay
        if (own(c,'delay') && !object(d)) fail('transformation.delay',['delay'],
          tr('A transformation delay needs an object.', 'La espera de una transformación necesita un objeto.'),
          tr('Set value to the delay in seconds.', 'Asigna a value la espera en segundos.'),
          numeric(d) && d >= 0 ? {value:d} : undefined)
        if (object(d)) {
          for (const field of contract.nonNegative) if (own(d,field) && (!numeric(d[field]) || d[field] < 0))
            fail('transformation.minimum',['delay',field],outOfRange,
              tr('Use a number greater than or equal to zero.', 'Usa un número mayor o igual a cero.'))
          for (const field of contract.probabilities)
            if (own(d,field) && (!numeric(d[field]) || d[field] < 0 || d[field] > 1))
              fail('transformation.chance',['delay',field],outOfRange,
                tr('Use a probability from 0 to 1.', 'Usa una probabilidad de 0 a 1.'))
        }
      }
      if (name === 'minecraft:buoyant') {
        if (own(c,'movement_type') && !contract.movements.includes(c.movement_type))
          fail('buoyant.movement',['movement_type'],tr('Unknown movement type.', 'Tipo de movimiento desconocido.'),
            tr('Choose one of ', 'Elige una opción entre ')+contract.movements.join(', ')+'.')
        if (Array.isArray(c.liquid_blocks)) c.liquid_blocks.forEach((b,i) => {
          if (!object(b) && !(typeof b === 'string' && b.trim()))
            fail('buoyant.block',['liquid_blocks',i],tr('Check the liquid block.', 'Revisa el bloque líquido.'),
              tr('Use a block ID or descriptor.', 'Usa un identificador o descriptor de bloque.'))
        })
      }
      if (!['minecraft:healable','minecraft:shareables'].includes(name) || !own(c,'items')) return
      if (!Array.isArray(c.items)) fail('entity.items',['items'],arrayMessage,
        tr('Use a list of item objects.', 'Usa una lista de objetos de ítems.'))
      else if (name === 'minecraft:healable') c.items.forEach((item,i) => {
        if (!object(item)) fail('healable.item',['items',i],
          tr('Each healing item needs an object.', 'Cada ítem curativo requiere un objeto.'),
          tr('Put the identifier in the item field.', 'Escribe el identificador en el campo item.'),
          typeof item === 'string' && item.length ? {item} : undefined)
        else if (own(item,'effects') && !(Array.isArray(item.effects) && item.effects.every(object)))
          fail('healable.effects',['items',i,'effects'],arrayMessage,
            tr('Use a list of effect objects.', 'Usa una lista de objetos de efectos.'),
            object(item.effects) ? [item.effects] : undefined)
      })
    }
    function visit(components, base) {
      if (!object(components)) return
      if (kind === 'block') checkBlock(components,base)
      if (kind !== 'entity') return tags(components,base)
      if (own(components,'mincraft:vertical_movement_action'))
        add('entity.vertical',[...base,'mincraft:vertical_movement_action'],'mincraft:vertical_movement_action',
          tr('The component namespace contains a spelling error.', 'El espacio de nombres contiene un error ortográfico.'),
          tr('Check for conflicts and rename the key to minecraft:vertical_movement_action.',
            'Comprueba posibles conflictos y cambia la clave a minecraft:vertical_movement_action.'),
          undefined,'warning',tr('An earlier suggestion omitted the letter e.', 'Una sugerencia anterior omitía la letra e.'),
          cannotLoad,'https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_vertical_movement.action')
      if (ctx.timer && own(components,'minecraft:timer')) timer(components['minecraft:timer'],[...base,'minecraft:timer'])
      if (ctx.strict) for (const [name,c] of Object.entries(components)) strict(name,c,[...base,name])
    }
    visit(body.components, [root,'components'])
    if (kind === 'block' && Array.isArray(body.permutations))
      body.permutations.forEach((p,i) => {
        const path=[root,'permutations',i]
        if (!object(p)) return field(path,root,needsObject)
        if (own(p,'components')&&!object(p.components)) return field(path.concat('components'),root,needsObject)
        visit(p.components,path.concat('components'))
      })
    if (kind === 'entity' && object(body.component_groups))
      for (const [group,c] of Object.entries(body.component_groups)) visit(c,[root,'component_groups',group])
    return issues
  }
  globalThis.SuperiorBedrock = Object.freeze({contract:Object.freeze(contract),context,compare,blockRules,blockDomains,placementValues,blockStateReferences,tagsFor,timerRange,inspect,translate:tr})
})()
