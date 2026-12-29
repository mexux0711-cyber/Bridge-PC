// Superior Bridge · IMe and hirxs · GPL-3.0
// The package compiler reads this literal as plain JSON. Keep boundary changes here.
(() => {
  'use strict'
  const contract = {
    "revision": 1,
    "stable": "1.26.70",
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
  const connectionURL = 'https://learn.microsoft.com/en-us/minecraft/creator/reference/content/blockreference/examples/blockcomponents/minecraftblock_connection_rule'
  const timerURL = 'https://learn.microsoft.com/en-us/minecraft/creator/reference/content/entityreference/examples/entitycomponents/minecraftcomponent_timer?view=minecraft-bedrock-stable'
  const tag = new RegExp(contract.tagPattern)
  const object = value => value !== null && typeof value === 'object' && !Array.isArray(value)
  const own = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key)
  const tr = (en, es) => globalThis.BridgeLocale?.code === 'es' ? es : en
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
    function blockRules(components,base) {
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
      if (kind === 'block') blockRules(components,base)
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
      body.permutations.forEach((p,i) => visit(p?.components,[root,'permutations',i,'components']))
    if (kind === 'entity' && object(body.component_groups))
      for (const [group,c] of Object.entries(body.component_groups)) visit(c,[root,'component_groups',group])
    return issues
  }
  globalThis.SuperiorBedrock = Object.freeze({contract:Object.freeze(contract),context,tagsFor,timerRange,inspect})
})()
