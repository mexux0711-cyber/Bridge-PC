// Superior Bridge · IMe and hirxs · GPL-3.0
// Offline Bedrock entity editor. Sources and version boundaries in quality/ENTITY-RULES.md.
(() => {
  'use strict';

  const presets = [
    ['blank', ['Blank', 'En blanco'],
      ['Start with physics and health. Choose each goal yourself.', 'Empieza con física y vida. Elige cada comportamiento.'],
      {}],
    ['golem', ['Small golem', 'Gólem pequeño'],
      ['Walks around and stays afloat. Uses the original small hitbox.', 'Pasea y flota en el agua. Usa la caja de colisión pequeña original.'],
      {family:'golem, mob', width:0.625, height:1, stroll:true, float:true}],
    ['peaceful', ['Peaceful creature', 'Criatura pacífica'],
      ['Wanders, looks at players and never starts a fight.', 'Pasea, mira a los jugadores y evita iniciar peleas.'],
      {family:'animal, mob', health:12, stroll:true, float:true, look:true}],
    ['hostile', ['Hostile creature', 'Criatura hostil'],
      ['Seeks visible players and fights back in melee.', 'Busca jugadores visibles y responde a los ataques cuerpo a cuerpo.'],
      {family:'monster, mob', height:1.8, speed:0.23, stroll:true, float:true, look:true, attackPlayer:true, retaliate:true}],
    ['pet', ['Pet', 'Mascota'],
      ['Tame it with a bone. It can follow its owner, sit and eat.', 'Domestícala con un hueso. Puede seguir a su dueño, sentarse y comer.'],
      {family:'animal, mob', health:10, height:0.8, stroll:true, float:true, look:true, tameable:true, followOwner:true, sit:true, feed:true}],
    ['companion', ['Companion', 'Compañero'],
      ['Once tamed, follows and defends its owner.', 'Una vez domesticado, sigue y defiende a su dueño.'],
      {family:'companion, mob', health:24, speed:0.3, damage:4, stroll:true, float:true, look:true, tameable:true, followOwner:true, defendOwner:true, sit:true, feed:true}],
    ['decoration', ['Decoration', 'Decoración'],
      ['Stays in place, resists damage and ignores pushes.', 'Permanece en su sitio, resiste el daño e ignora los empujes.'],
      {family:'decoration', mode:'still', speed:0, gravity:false, pushable:false, pushableByBlock:false, resistance:1, invulnerable:true, persistent:true}],
    ['flying', ['Flying creature', 'Criatura voladora'],
      ['Chooses destinations in the air and can fly over water.', 'Elige destinos en el aire y puede sobrevolar el agua.'],
      {family:'flying, mob', mode:'fly', gravity:false, health:8, width:0.5, height:0.7, speed:0.3, stroll:true, look:true}],
    ['aquatic', ['Aquatic creature', 'Criatura acuática'],
      ['Swims and breathes underwater. Spawn it in water.', 'Nada y respira bajo el agua. Hazla aparecer en el agua.'],
      {family:'fish, mob', mode:'swim', gravity:false, health:6, width:0.5, height:0.4, speed:0.12, stroll:true}]
  ];
  const templates = presets.map(([id,label,description]) => ({id,label,description}));
  function defaults(templateId='blank') {
    const [template,,,values] = presets.find(([id]) => id === templateId) || presets[0];
    return {
      template, family:'mob', health:20, initial:values.health ?? 20, speed:0.2, damage:3,
      resistance:0, scale:1, width:0.6, height:1, gravity:true, collision:true,
      fireproof:false, invulnerable:false, pushable:true, pushableByBlock:true, nameable:true,
      persistent:false, spawnable:true, summonable:true,
      mode:'walk', stroll:false, look:false, lookDistance:6, float:false, avoidWater:true,
      avoidDamage:true, followMob:false, followType:'', followFamily:'', tempt:false, temptItem:'minecraft:apple',
      attackPlayer:false, attackMobs:false, attackFamilies:'monster', retaliate:false,
      flee:false, fleeFamilies:'monster', attackSpeed:1, detection:16,
      tameable:false, tameItem:'minecraft:bone', tameChance:0.33,
      followOwner:false, defendOwner:false, sit:false,
      feed:false, feedItem:'minecraft:beef', heal:4, breed:false, breedItem:'minecraft:wheat',
      interact:false, interactItem:'minecraft:stick',
      ...values
    };
  }

  const mobile = m => m.mode !== 'still';
  const walking = m => m.mode === 'walk';
  const fights = m => m.attackPlayer || m.attackMobs || m.retaliate || (m.tameable && m.defendOwner);
  const field = category => (key,type,label,help,extra={}) => ({key,category,type,label,help,...extra});
  const general = field('general'), movement = field('movement'), combat = field('combat'), interaction = field('interaction');
  const range = (min,max,step=1,when) => ({min,max,step,...(when ? {when} : {})});
  // Creator stable documents a signed 1e8 collision range with negatives
  // treated as zero. New boxes need positive extents. Scale has no published
  // cap. Test float representability without rounding project values.
  const dimensions = ['width','height','scale'];
  function dimension(key,value) {
    const max = key==='scale' ? 3.4028234663852886e38 : 1e8;
    const valid = dimensions.includes(key) && Number.isFinite(value) && value<=max && Math.fround(value)>0;
    return {max,valid,extreme:valid&&(value<0.01||value>64)};
  }
  function decimal(raw) {
    const s=String(raw).trim().replace(/[０-９٠-٩۰-۹]/g,c=>String(c.charCodeAt(0)-(c<'۰'?1632:c<'０'?1776:65296)))
      .replace(/[，,٫]/g,'.').replace('−','-');
    return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;
  }
  const dimensionField=key=>({dimension:true,min:0,max:dimension(key,1).max,step:0.001});
  const fields = [
    general('family','text',['Families','Familias'],
      ['Separate names with commas. Other mobs use these tags to choose targets.', 'Separa los nombres con comas. Otras criaturas usan estas etiquetas para elegir objetivos.']),
    general('health','number',['Maximum health','Vida máxima'],
      ['Two health points equal one heart.', 'Dos puntos de vida equivalen a un corazón.'],range(1,1024)),
    general('initial','number',['Starting health','Vida inicial'],
      ['Health when spawned. Keep it at or below the maximum.', 'Vida al aparecer. Debe ser igual o inferior a la máxima.'],range(1,1024)),
    general('resistance','number',['Knockback resistance','Resistencia al retroceso'],
      ['Choose 0 for normal knockback or 1 for full resistance.', 'Elige 0 para el retroceso normal o 1 para resistirlo por completo.'],range(0,1,0.01)),
    general('width','number',['Width','Anchura'],
      ['Configured width and depth in blocks.', 'Anchura y profundidad configuradas en bloques.'],dimensionField('width')),
    general('height','number',['Height','Altura'],
      ['Configured height in blocks.', 'Altura configurada en bloques.'],dimensionField('height')),
    general('scale','number',['Scale','Escala'],
      ['Scales the entity. A value of 1 keeps the original size.', 'Cambia el tamaño de la entidad. El valor 1 conserva el tamaño original.'],dimensionField('scale')),
    general('gravity','boolean',['Gravity','Gravedad'],
      ['Pulls the entity downward. Disable for a floating decoration.', 'Atrae la entidad hacia abajo. Desactívala para una decoración flotante.']),
    general('collision','boolean',['Block collision','Colisión con bloques'],
      ['Stops the entity from passing through solid blocks.', 'Impide que atraviese bloques sólidos.']),
    general('fireproof','boolean',['Fire immunity','Inmunidad al fuego'],
      ['Protects against fire damage.', 'Protege contra el daño por fuego.']),
    general('invulnerable','boolean',['Block damage','Impedir daño'],
      ['Ignores damage detected by the damage sensor. Commands can still remove the entity.', 'Ignora el daño detectado por el sensor. Los comandos aún pueden eliminar la entidad.']),
    general('pushable','boolean',['Pushed by entities','Empuje de entidades'],
      ['Allows nearby entities to push it.', 'Permite que las entidades cercanas la empujen.']),
    general('pushableByBlock','boolean',['Pushed by blocks','Empuje de bloques'],
      ['Allows pistons and shulker boxes to move it.', 'Permite que pistones y cajas de shulker la muevan.']),
    general('nameable','boolean',['Name tag','Etiqueta de nombre'],
      ['Lets players give it a name.', 'Permite que los jugadores le den un nombre.']),
    general('persistent','boolean',['Persistent','Persistente'],
      ['Keeps the entity from despawning naturally.', 'Evita que desaparezca de forma natural.']),
    general('spawnable','boolean',['Spawn egg','Huevo generador'],
      ['Enables a spawn egg. Natural spawning needs a separate rule.', 'Habilita el huevo generador. La aparición natural requiere una regla aparte.']),
    general('summonable','boolean',['Allow /summon','Permitir /summon'],
      ['Lets commands summon this identifier.', 'Permite invocar este identificador con comandos.']),
    movement('mode','select',['Movement','Movimiento'],
      ['Choose walking, staying still, flying or swimming. Standing still suspends travel goals.', 'Elige caminar, quedarse quieta, volar o nadar. Quedarse quieta suspende los desplazamientos.'],
      {options:['walk','still','fly','swim']}),
    movement('speed','number',['Movement speed','Velocidad de movimiento'],
      ['Base speed before goal multipliers. Try 0.2 for a walking mob.', 'Velocidad base antes de los multiplicadores. Prueba 0,2 para caminar.'],range(0,2,0.01,mobile)),
    movement('stroll','boolean',['Roam randomly','Pasear al azar'],
      ['Chooses a path on land, in the air or in water while idle.', 'Cuando está libre, busca una ruta por tierra, aire o agua.'],{when:mobile}),
    movement('look','boolean',['Look at players','Mirar a los jugadores'],
      ['Occasionally turns toward a nearby player without approaching.', 'De vez en cuando se gira hacia un jugador cercano sin acercarse.']),
    movement('lookDistance','number',['Look distance','Distancia de mirada'],
      ['Maximum distance in blocks to notice a player.', 'Distancia máxima en bloques para ver a un jugador.'],range(1,64,1,m=>m.look)),
    movement('float','boolean',['Stay afloat','Flotar en el agua'],
      ['Tries to reach the surface when a walking mob falls in water.', 'Intenta salir a la superficie si la criatura terrestre cae al agua.'],{when:walking}),
    movement('avoidWater','boolean',['Avoid water','Evitar el agua'],
      ['Prefers a dry route when walking.', 'Prefiere rutas por tierra al caminar.'],{when:walking}),
    movement('avoidDamage','boolean',['Avoid dangerous blocks','Evitar bloques peligrosos'],
      ['Routes around damaging blocks when a safe path exists.', 'Rodea los bloques dañinos cuando hay una ruta segura.'],{when:mobile}),
    movement('followMob','boolean',['Follow another mob','Seguir a otra criatura'],
      ['Looks for a nearby mob. By default Bedrock excludes players and the same species.', 'Busca una criatura cercana. Por defecto Bedrock excluye jugadores y criaturas de la misma especie.'],{when:mobile}),
    movement('followType','entity',['Preferred entity','Entidad preferida'],
      ['Optional since 1.21.80. Prefers this type among matching mobs. Other matches are allowed.', 'Opcional desde 1.21.80. Prefiere este tipo entre las criaturas válidas. Puede seguir a otras.'],{when:m=>mobile(m)&&m.followMob}),
    movement('followFamily','text',['Families to follow','Familias que seguirá'],
      ['Optional since 1.21.80. Enter family names like cow, sheep to limit the search.', 'Opcional desde 1.21.80. Escribe familias como cow, sheep para limitar la búsqueda.'],{when:m=>mobile(m)&&m.followMob}),
    movement('tempt','boolean',['Follow a held item','Seguir un objeto en la mano'],
      ['Approaches a player holding the chosen item. The item stays in the hand.', 'Se acerca al jugador que tenga el objeto elegido en la mano. El objeto se conserva.'],{when:mobile}),
    movement('temptItem','item',['Lure item','Objeto de atracción'],
      ['Use an item ID such as minecraft:apple.', 'Usa un ID de objeto como minecraft:apple.'],{when:m=>mobile(m)&&m.tempt}),
    combat('attackPlayer','boolean',['Attack players','Atacar a jugadores'],
      ['Chooses visible players as melee targets.', 'Elige jugadores visibles como objetivos de combate cuerpo a cuerpo.'],{when:mobile}),
    combat('attackMobs','boolean',['Attack selected families','Atacar a familias concretas'],
      ['Targets visible mobs in any of the selected families.', 'Busca criaturas visibles de cualquiera de las familias elegidas.'],{when:mobile}),
    combat('attackFamilies','text',['Target families','Familias objetivo'],
      ['Enter family tags such as zombie, skeleton. Use the separate switch for players.', 'Escribe etiquetas como zombie, skeleton. Usa el control de jugadores para atacarlos.'],{when:m=>mobile(m)&&m.attackMobs}),
    combat('retaliate','boolean',['Fight back','Contraatacar'],
      ['Targets the attacker after being hurt, even outside the selected families.', 'Responde a quien le haga daño, incluso si pertenece a otra familia.'],{when:mobile}),
    combat('flee','boolean',['Flee from danger','Huir del peligro'],
      ['Moves away from selected families before pursuing other targets.', 'Se aleja de las familias elegidas antes de perseguir otros objetivos.'],{when:mobile}),
    combat('fleeFamilies','text',['Families to avoid','Familias que evitará'],
      ['Enter family tags such as monster or player.', 'Escribe etiquetas de familia como monster o player.'],{when:m=>mobile(m)&&m.flee}),
    combat('damage','number',['Attack damage','Daño de ataque'],
      ['Health points dealt by a base melee hit.', 'Puntos de daño de un golpe base cuerpo a cuerpo.'],range(1,50,1,m=>mobile(m)&&fights(m))),
    combat('attackSpeed','number',['Attack cooldown','Espera entre ataques'],
      ['Seconds between melee hits. Smaller numbers attack faster.', 'Segundos entre golpes. Un valor menor permite atacar más rápido.'],range(0.05,60,0.05,m=>mobile(m)&&fights(m))),
    combat('detection','number',['Detection range','Distancia de detección'],
      ['Search radius in blocks for threats, targets, lures and other mobs to follow.', 'Radio de búsqueda en bloques para amenazas, objetivos, objetos de atracción y criaturas que seguir.'],
      range(1,128,1,m=>mobile(m)&&(fights(m)||m.flee||m.tempt||m.followMob))),
    interaction('tameable','boolean',['Tameable','Domesticable'],
      ['A successful tame assigns an owner and unlocks the enabled owner behaviors.', 'La domesticación asigna un dueño y activa los comportamientos elegidos para él.']),
    interaction('tameItem','item',['Taming item','Objeto de domesticación'],
      ['Use this item on a wild creature to try to tame it.', 'Usa este objeto en una criatura salvaje para intentar domesticarla.'],{when:m=>m.tameable}),
    interaction('tameChance','number',['Taming probability','Probabilidad de domesticación'],
      ['Chance per attempt. Use 1 for success on every attempt.', 'Probabilidad por intento. El valor 1 garantiza el éxito.'],range(0.01,1,0.01,m=>m.tameable)),
    interaction('followOwner','boolean',['Follow owner','Seguir al dueño'],
      ['Starts following at 6 blocks and stops at 2 blocks.', 'Empieza a seguir a 6 bloques y se detiene a 2 bloques.'],{when:m=>mobile(m)&&m.tameable}),
    interaction('defendOwner','boolean',['Defend owner','Defender al dueño'],
      ['Attacks whoever hurts the owner after taming.', 'Tras la domesticación, ataca a quien lastime al dueño.'],{when:m=>mobile(m)&&m.tameable}),
    interaction('sit','boolean',['Sit on command','Sentarse por orden'],
      ['Lets the owner ask the pet to stay seated.', 'Permite que el dueño le pida a la mascota que permanezca sentada.'],{when:m=>m.tameable}),
    interaction('feed','boolean',['Feed to heal','Alimentar para curar'],
      ['Players can use food to restore lost health.', 'Permite usar comida para recuperar la vida perdida.']),
    interaction('feedItem','item',['Healing food','Comida curativa'],
      ['Choose the item players give to the injured creature.', 'Elige el objeto que darán los jugadores a la criatura herida.'],{when:m=>m.feed}),
    interaction('heal','number',['Health restored','Vida recuperada'],
      ['Health points restored per item, up to maximum health.', 'Puntos recuperados por objeto hasta alcanzar la vida máxima.'],range(1,1024,1,m=>m.feed)),
    interaction('breed','boolean',['Breed','Reproducirse'],
      ['Feed two adults of the same type. Tameable adults need an owner first.', 'Alimenta a dos adultos del mismo tipo. Si son domesticables, primero necesitan un dueño.'],{when:mobile}),
    interaction('breedItem','item',['Breeding food','Comida de reproducción'],
      ['Also speeds up growth when given to a baby.', 'También acelera el crecimiento al dársela a una cría.'],{when:m=>mobile(m)&&m.breed}),
    interaction('interact','boolean',['React to an item','Reaccionar a un objeto'],
      ['Using the item activates a two-second signal for the resource pack. The item is kept.', 'Usar el objeto activa una señal de dos segundos para el paquete de recursos. El objeto se conserva.']),
    interaction('interactItem','item',['Interaction item','Objeto de interacción'],
      ['Choose an item distinct from taming and food items.', 'Elige un objeto distinto de los usados para domesticar y alimentar.'],{when:m=>m.interact})
  ];

  const formats = ['1.26.70','1.26.30','1.26.0','1.21.130','1.21.80','1.21.0','1.20.80'];
  const version = v => {
    const parts = /^(\d+)\.(\d+)\.(\d+)$/.exec(String(v));
    return parts ? parts.slice(1).map(Number) : [];
  };
  function compare(a,b) {
    const x = version(a), y = version(b);
    return x.length && y.length ? x[0]-y[0] || x[1]-y[1] || x[2]-y[2] : NaN;
  }
  function format(target=formats[0]) {
    return formats.find(f=>compare(target,f)>=0);
  }
  const split = text => typeof text === 'string' ? [...new Set(text.split(',').map(s=>s.trim()).filter(Boolean))] : [];
  const validId = id => typeof id === 'string' && /^[a-z0-9_]+:[a-z0-9_.-]+$/.test(id) && !id.includes('..');
  const targets = m => [...new Set([...(m.attackPlayer ? ['player'] : []),...(m.attackMobs ? split(m.attackFamilies) : [])])];
  const normalize = model => ({...defaults(model?.template),...model});
  function issues(model,target=formats[0],options={}) {
    const m = normalize(model), result = [];
    const note = level => (en,es,fix) => result.push({level,message:[en,es],...(fix ? {fix} : {})});
    const error = note('error'), warning = note('warning'), suggest = note('suggestion');
    if (!options.preserveVersion && !format(target))
      error('Choose a project target of 1.20.80 or later.', 'Elige un objetivo de proyecto 1.20.80 o posterior.');
    if (!options.preserveVersion && compare(target,formats[0])>0)
      warning('The newest supported entity format is 1.26.70. Test on the target release.', 'El formato de entidad más reciente compatible es 1.26.70. Prueba en la versión de destino.');
    for (const f of fields) {
      if (f.when && !f.when(m)) continue;
      const value = m[f.key], [en,es] = f.label;
      if (f.dimension) {
        const d=dimension(f.key,value);
        if (!d.valid) error(en+' must be positive and at most '+d.max+'.',es+' debe ser mayor que cero y como máximo '+d.max+'.',
          {[f.key]:defaults(m.template)[f.key]});
        else if(d.extreme) warning(en+' is unusually large or small. Test in Minecraft.',es+' tiene un tamaño poco habitual. Pruébalo en Minecraft.');
        continue;
      }
      if (f.type === 'number' && (!Number.isFinite(value) || value<f.min || value>f.max || (f.step===1 && !Number.isInteger(value)))) {
        const integer = f.step===1;
        error(en+' needs '+(integer?'an integer':'a number')+' from '+f.min+' to '+f.max+'.',
          es+' requiere '+(integer?'un entero':'un número')+' entre '+f.min+' y '+f.max+'.',
          {[f.key]:defaults(m.template)[f.key]});
      }
      if (f.type === 'boolean' && typeof value !== 'boolean')
        error('Enable or disable '+en+'.', 'Activa o desactiva '+es+'.', {[f.key]:defaults(m.template)[f.key]});
      if (f.type === 'select' && !f.options.includes(value))
        error('Choose a movement mode.', 'Elige un modo de movimiento.', {mode:'walk'});
      if ((f.type === 'item' || (f.type === 'entity' && value!=='')) && !validId(value))
        error(en+' needs an identifier with a namespace.', es+' requiere un identificador con espacio de nombres.', {[f.key]:defaults(m.template)[f.key]});
      if (f.type === 'text' && !(f.key==='followFamily' && value==='')) {
        const names = split(value);
        if (!names.length || names.some(s=>!/^[a-z0-9_.-]+$/.test(s)))
          error('Use comma-separated family tags in '+en+'.', 'Usa etiquetas de familia separadas por comas en '+es+'.', {[f.key]:defaults(m.template)[f.key]});
      }
    }
    if (m.initial>m.health && Number.isInteger(m.health) && m.health>0)
      error('Starting health exceeds maximum health.', 'La vida inicial supera la máxima.', {initial:m.health});
    if (!m.spawnable && !m.summonable)
      warning('Without an egg or /summon, another spawning mechanism is needed.', 'Sin huevo ni /summon, se necesita otro método de aparición.', {summonable:true});
    if (!m.collision && m.gravity)
      warning('With gravity and no collision the entity can fall through the ground.', 'Con gravedad y sin colisión la entidad puede caer a través del suelo.', {collision:true});
    if (m.invulnerable && m.feed)
      suggest('Healing is rarely needed when damage is blocked.', 'La curación rara vez es necesaria con el daño bloqueado.', {feed:false});
    if (!m.tameable && (m.followOwner || m.defendOwner || m.sit))
      warning('Owner commands are inactive until taming is enabled.', 'Las órdenes del dueño están inactivas hasta habilitar la domesticación.', {tameable:true});
    if (m.interact && ((m.tameable && m.interactItem===m.tameItem) || (m.feed && m.interactItem===m.feedItem) || (mobile(m) && m.breed && m.interactItem===m.breedItem)))
      error('Use a different interaction item to avoid consuming food or taming by mistake.', 'Elige otro objeto de interacción para evitar que se consuma comida o se domestique por error.');
    if (m.tameable && m.feed && m.tameItem===m.feedItem)
      warning('A hurt wild mob might use the taming item to heal.', 'Una criatura salvaje herida podría usar el objeto de domesticación para curarse.');
    if (!mobile(m)) {
      const suspended = ['stroll','followMob','tempt','attackPlayer','attackMobs','retaliate','flee','followOwner','defendOwner','breed','float'].filter(k=>m[k]);
      if (suspended.length)
        warning('Standing still suspends travel, combat and breeding goals. Clear the suspended goals to keep it still.',
          'Al quedarse quieta se suspenden el desplazamiento, el combate y la reproducción. Borra esos comportamientos para mantenerla quieta.',
          Object.fromEntries(suspended.map(k=>[k,false])));
      return result;
    }
    if (m.speed===0)
      error('A mobile entity needs speed. Choose Still for a stationary entity.', 'Una entidad móvil necesita velocidad. Elige Quieta para una entidad inmóvil.', {speed:0.2});
    if (m.mode==='swim' && m.gravity)
      warning('Gravity can pull swimmers down. Disable it for free swimming.', 'La gravedad puede hundir a las criaturas acuáticas. Desactívala para que naden libremente.', {gravity:false});
    if (m.mode==='walk' && m.gravity===false)
      suggest('Ground navigation works best with gravity.', 'La navegación terrestre funciona mejor con gravedad.', {gravity:true});
    if (m.followMob && (m.followFamily || m.followType) && !(compare(target,'1.21.80')>=0))
      error('Following a preferred type or family requires 1.21.80. Clear the filters to follow a nearby mob.', 'Seguir un tipo o familia requiere 1.21.80. Borra los filtros para seguir a una criatura cercana.', {followFamily:'',followType:''});
    if (m.followMob && m.detection<=3)
      error('Mob search range must exceed the three-block stopping distance.', 'El radio de búsqueda debe superar los tres bloques de distancia de parada.', {detection:16});
    const attacking = targets(m), avoiding = m.flee ? split(m.fleeFamilies) : [], following = m.followMob ? split(m.followFamily) : [];
    if (m.attackMobs && split(m.attackFamilies).includes('player'))
      error('Select players with the player switch. Reserve the family list for mobs.', 'Elige jugadores con el control de jugadores. Reserva la lista de familias para criaturas.',
        {attackPlayer:!m.tempt && !m.tameable,attackMobs:attacking.length>1,attackFamilies:attacking.filter(s=>s!=='player').join(', ') || 'monster'});
    else if (m.attackPlayer && (m.tameable || m.tempt))
      error('Attacking players competes with taming or following their item.', 'Atacar a jugadores interfiere con la domesticación o el seguimiento de su objeto.', {attackPlayer:false});
    if (attacking.some(s=>avoiding.includes(s)))
      error('The same family cannot be both a target and a threat to flee.', 'No se puede atacar y evitar a la misma familia.', {flee:false});
    if (following.some(s=>attacking.includes(s) || avoiding.includes(s)))
      error('Choose a family to follow that is neither attacked nor avoided.', 'Elige una familia para seguir que no sea objetivo de ataque ni de huida.', {followMob:false});
    if (avoiding.includes('player') && (m.tempt || m.tameable))
      error('Fleeing players prevents approaching them for lures or taming.', 'Huir de los jugadores impide acercarse para la atracción o domesticación.', {flee:false});
    if (m.retaliate && m.invulnerable)
      error('Fighting back requires receiving damage.', 'Para contraatacar hay que recibir daño.', {retaliate:false});
    if (m.attackMobs && attacking.some(s=>split(m.family).includes(s)))
      warning('This mob can target its own family.', 'La criatura puede atacar a su propia familia.', {attackMobs:false});
    if (m.flee && (m.retaliate || (m.tameable && m.defendOwner)))
      warning('Fleeing has priority over fighting back and protecting the owner.', 'Huir tiene prioridad sobre contraatacar y defender al dueño.', {flee:false});
    if (!m.stroll && !m.followMob && !m.tempt && !m.followOwner && !fights(m) && !m.flee && !m.breed)
      suggest('Enable roaming to let it explore when idle.', 'Activa el paseo para que explore cuando esté libre.', {stroll:true});
    return result;
  }

  const familyFilter = value => ({test:'is_family',subject:'other',value});
  const anyFamily = names => names.length===1 ? familyFilter(names[0]) : {any_of:names.map(familyFilter)};
  const self = event => ({event,target:'self'});
  const groups = (...names) => ({component_groups:names});
  function movementComponents(c,m,ver) {
    if (m.look) c['minecraft:behavior.look_at_player'] = {priority:10,look_distance:m.lookDistance,probability:0.02};
    if (!mobile(m)) return;
    c['minecraft:movement'] = {value:m.speed};
    const avoid = m.avoidDamage ? {avoid_damage_blocks:true} : {};
    if (m.mode==='swim') {
      c['minecraft:underwater_movement'] = {value:m.speed};
      c['minecraft:movement.sway'] = {sway_amplitude:0};
      c['minecraft:navigation.generic'] = {can_swim:true,can_walk:false,can_sink:false,can_breach:false,can_path_over_water:false,...avoid};
      c['minecraft:breathable'] = {breathes_air:false,breathes_water:true,total_supply:15,suffocate_time:0};
      if (m.stroll) c['minecraft:behavior.random_swim'] = {priority:9,speed_multiplier:1,interval:0,xz_dist:16,y_dist:4};
    } else if (m.mode==='fly') {
      c['minecraft:can_fly'] = {};
      c['minecraft:movement.fly'] = {};
      c['minecraft:navigation.fly'] = {can_path_from_air:true,can_path_over_water:true,...avoid};
      if (m.stroll) c['minecraft:behavior.random_fly'] = {priority:9,speed_multiplier:1,xz_dist:15,y_dist:4};
    } else {
      c['minecraft:movement.basic'] = {};
      c['minecraft:navigation.walk'] = {avoid_water:m.avoidWater,...avoid};
      c['minecraft:jump.static'] = {};
      if (m.float) c['minecraft:behavior.float'] = {priority:0};
      // The small golem used priority 6. Keep it when no competing goals exist.
      if (m.stroll) c['minecraft:behavior.random_stroll'] = {
        priority:m.tempt || m.followMob || m.breed || m.tameable ? 9 : 6,speed_multiplier:1
      };
    }
    if (m.tempt) c['minecraft:behavior.tempt'] = {
      priority:6,speed_multiplier:1.2,within_radius:m.detection,items:[m.temptItem]
    };
    if (m.followMob) {
      const goal = {priority:7,search_range:m.detection,speed_multiplier:1,stop_distance:3};
      if (compare(ver,'1.21.80')>=0) {
        if (m.followType) goal.preferred_actor_type = m.followType;
        if (m.followFamily) goal.filters = anyFamily(split(m.followFamily));
      }
      c['minecraft:behavior.follow_mob'] = goal;
    }
  }

  function combatComponents(c,tamed,m) {
    if (!mobile(m)) return;
    if (m.flee) c['minecraft:behavior.avoid_mob_type'] = {
      priority:2,entity_types:[{filters:anyFamily(split(m.fleeFamilies)),max_dist:m.detection,
        walk_speed_multiplier:1.2,sprint_speed_multiplier:1.5}]
    };
    if (!fights(m)) return;
    if (m.tameable && m.defendOwner) tamed['minecraft:behavior.owner_hurt_by_target'] = {priority:1};
    if (m.retaliate) c['minecraft:behavior.hurt_by_target'] = {priority:2};
    const names = targets(m);
    if (names.length) c['minecraft:behavior.nearest_attackable_target'] = {
      priority:3,must_see:true,reselect_targets:true,
      entity_types:[{filters:anyFamily(names),max_dist:m.detection}]
    };
    // An owner-only defender has no attack components while wild.
    const fighter = names.length || m.retaliate ? c : tamed;
    fighter['minecraft:follow_range'] = {value:m.detection,max:m.detection};
    fighter['minecraft:attack'] = {damage:m.damage};
    fighter['minecraft:behavior.melee_attack'] = {priority:3,speed_multiplier:1.1,track_target:true,cooldown_time:m.attackSpeed};
  }

  function addLifecycle(entity,m,id,ver,tamed) {
    const {components:c,component_groups:g,events:e} = entity;
    const prefix = id.split(':')[0]+':bridge_';
    const wild = prefix+'wild', pet = prefix+'tamed', tame = prefix+'tame';
    const adult = prefix+'adult', child = prefix+'baby', grow = prefix+'grow';
    const spawn = [];
    if (m.tameable) {
      spawn.push(wild);
      g[wild] = {'minecraft:tameable':{probability:m.tameChance,tame_items:[m.tameItem],tame_event:self(tame)}};
      tamed['minecraft:is_tamed'] = {};
      if (mobile(m) && m.followOwner) tamed['minecraft:behavior.follow_owner'] = {priority:5,start_distance:6,stop_distance:2,speed_multiplier:1.1};
      if (m.sit) {
        tamed['minecraft:sittable'] = {};
        tamed['minecraft:behavior.stay_while_sitting'] = {priority:1};
      }
      g[pet] = tamed;
      e[tame] = {remove:groups(wild),add:groups(pet)};
    }
    if (m.feed) c['minecraft:healable'] = {items:[{item:m.feedItem,heal_amount:m.heal}]};
    if (mobile(m) && m.breed) {
      spawn.push(adult);
      const breeding = {require_tame:m.tameable,breed_items:[m.breedItem]};
      if (m.feed && m.feedItem===m.breedItem) breeding.require_full_health = true;
      if (compare(ver,'1.26.0')>=0) {
        // The shipped cow and wolf use minecraft:offspring, despite an older Learn migration note.
        c['minecraft:offspring'] = {offspring_pairs:{[id]:id}};
        breeding.breeds_with = {[id]:{}};
      } else {
        breeding.breeds_with = {mate_type:id,baby_type:id,breed_event:{event:'minecraft:entity_born',target:'baby'}};
      }
      g[adult] = {
        'minecraft:breedable':breeding,
        'minecraft:behavior.breed':{priority:4,speed_multiplier:1},
        'minecraft:scale':{value:m.scale}
      };
      g[child] = {
        'minecraft:is_baby':{},
        'minecraft:scale':{value:m.scale/2},
        'minecraft:ageable':{duration:1200,feed_items:[m.breedItem],grow_up:self(grow)},
        'minecraft:behavior.follow_parent':{priority:5,speed_multiplier:1.1}
      };
      // Check inherited owner state at birth. Do not assign an owner by adding is_tamed.
      e['minecraft:entity_born'] = m.tameable ? {sequence:[
        {filters:{test:'is_tamed',value:true},add:groups(child,pet)},
        {filters:{test:'is_tamed',value:false},add:groups(child,wild)}
      ]} : {add:groups(child)};
      e[grow] = {remove:groups(child),add:groups(adult)};
    } else if (m.scale!==1) c['minecraft:scale'] = {value:m.scale};
    if (spawn.length) e['minecraft:entity_spawned'] = {add:groups(...spawn)};
    if (m.interact) {
      const property = prefix+'interaction', start = prefix+'react', stop = prefix+'reset', timer = prefix+'reacting';
      entity.description.properties = {[property]:{type:'bool',default:false,client_sync:true}};
      c['minecraft:interact'] = {interactions:[{
        on_interact:{...self(start),filters:{all_of:[
          familyFilter('player'),
          {test:'has_equipment',domain:'hand',subject:'other',value:m.interactItem},
          {test:'bool_property',subject:'self',domain:property,value:false}
        ]}},
        use_item:false,swing:true
      }]};
      // BDS 1.26.71.1 rejects even a scalar constant in strict 1.26.70 actors.
      const time = compare(ver,'1.26.50')>=0 ? {min:2,max:2} : 2;
      g[timer] = {'minecraft:timer':{time,looping:false,time_down_event:self(stop)}};
      e[start] = {set_property:{[property]:true},add:groups(timer)};
      e[stop] = {set_property:{[property]:false},remove:groups(timer)};
    }
  }

  function build(model,id,target=formats[0],options={}) {
    const m = normalize(model), ver = options.preserveVersion ? target : format(target);
    if (!options.preserveVersion) {
      if (!validId(id) || id.startsWith('minecraft:')) throw Error('Use a custom entity ID such as studio:brisa.');
      const issue = issues(m,target).find(x=>x.level==='error');
      if (issue) throw Object.assign(Error(issue.message[0]),{issue});
    }
    const description = {identifier:id,is_spawnable:m.spawnable,is_summonable:m.summonable,is_experimental:false};
    const components = {
      'minecraft:type_family':{family:split(m.family)},
      'minecraft:health':{value:m.initial,max:m.health},
      'minecraft:collision_box':{width:m.width,height:m.height},
      'minecraft:physics':{has_gravity:m.gravity,has_collision:m.collision}
    };
    const entity = {description,components,component_groups:{},events:{}}, tamed = {};
    if (m.resistance) components['minecraft:knockback_resistance'] = {value:m.resistance};
    if (m.nameable) components['minecraft:nameable'] = {};
    if (m.persistent) components['minecraft:persistent'] = {};
    if (m.fireproof) components['minecraft:fire_immune'] = {};
    if (m.invulnerable) components['minecraft:damage_sensor'] = {
      triggers:{cause:'all',deals_damage:compare(ver,'1.21.40')>=0 ? 'no' : false}
    };
    if (compare(ver,'1.26.10')>=0) {
      if (m.pushable) components['minecraft:pushable_by_entity'] = {};
      if (m.pushableByBlock) components['minecraft:pushable_by_block'] = {};
    } else components['minecraft:pushable'] = {is_pushable:m.pushable,is_pushable_by_piston:m.pushableByBlock};
    movementComponents(components,m,ver);
    combatComponents(components,tamed,m);
    addLifecycle(entity,m,String(id),ver,tamed);
    if (!Object.keys(entity.component_groups).length) delete entity.component_groups;
    if (!Object.keys(entity.events).length) delete entity.events;
    return {format_version:ver,'minecraft:entity':entity};
  }

  const asList = value => Array.isArray(value) ? value : value==null ? [] : [value];
  const numeric = (value,fallback) => Number.isFinite(value) ? value : fallback;
  const itemId = (value,fallback) => {
    const first = asList(value)[0], id = first?.item ?? first?.name ?? first;
    if (typeof id!=='string' || !id) return fallback;
    return id.includes(':') ? id : 'minecraft:'+id;
  };
  function families(filter) {
    const parts = asList(filter?.any_of ?? filter);
    if (!parts.every(f=>f?.test==='is_family' && f.subject==='other' && typeof f.value==='string' &&
      (!f.operator || ['equals','==','='].includes(f.operator)))) return [];
    return parts.map(f=>f.value);
  }
  function read(bp) {
    // Read only direct components and the editor's named groups. Unrelated groups can
    // be mutually exclusive, so flattening the entire file would fabricate behaviors.
    const entity = bp?.['minecraft:entity'] ?? bp;
    const d = entity?.description ?? {}, c = entity?.components ?? {}, g = entity?.component_groups ?? {};
    const prefix = String(d.identifier).split(':')[0]+':bridge_';
    const pet = g[prefix+'tamed'] ?? {}, wild = g[prefix+'wild'] ?? {}, adult = g[prefix+'adult'] ?? {};
    const m = defaults();
    const tags = asList(c['minecraft:type_family']?.family).filter(x=>typeof x==='string');
    if (tags.length) m.family = tags.join(', ');
    m.spawnable = d.is_spawnable===true;
    m.summonable = d.is_summonable===true;
    const health = c['minecraft:health'], physics = c['minecraft:physics'], hitbox = c['minecraft:collision_box'];
    m.health = numeric(health?.max,numeric(health?.value,m.health));
    m.initial = numeric(health?.value,m.health);
    m.scale = numeric((adult['minecraft:scale'] ?? c['minecraft:scale'])?.value,m.scale);
    m.width = numeric(hitbox?.width,m.width);
    m.height = numeric(hitbox?.height,m.height);
    m.gravity = physics?.has_gravity!==false;
    m.collision = physics?.has_collision!==false;
    m.nameable = !!c['minecraft:nameable'];
    m.persistent = !!c['minecraft:persistent'];
    m.fireproof = !!c['minecraft:fire_immune'];
    m.resistance = numeric(c['minecraft:knockback_resistance']?.value,0);
    m.invulnerable = asList(c['minecraft:damage_sensor']?.triggers)
      .some(x=>x?.cause==='all' && ['no',false].includes(x.deals_damage) && !x.on_damage?.filters);
    const push = c['minecraft:pushable'];
    m.pushable = push ? push.is_pushable!==false : !!c['minecraft:pushable_by_entity'];
    m.pushableByBlock = push ? push.is_pushable_by_piston!==false : !!c['minecraft:pushable_by_block'];
    const walk = c['minecraft:navigation.walk'], fly = c['minecraft:navigation.fly'];
    const swim = c['minecraft:navigation.swim'] ?? c['minecraft:navigation.generic'];
    m.mode = fly || c['minecraft:movement.fly'] ? 'fly' :
      c['minecraft:navigation.swim'] || swim?.can_swim && swim.can_walk===false ? 'swim' :
      walk || c['minecraft:movement'] ? 'walk' : 'still';
    m.speed = numeric(c['minecraft:movement']?.value,mobile(m) ? m.speed : 0);
    m.stroll = !!(c['minecraft:behavior.random_stroll'] || c['minecraft:behavior.random_swim'] || c['minecraft:behavior.random_fly']);
    m.float = !!c['minecraft:behavior.float'];
    if (walk) m.avoidWater = !!walk.avoid_water;
    if (mobile(m)) m.avoidDamage = !!(walk ?? fly ?? swim)?.avoid_damage_blocks;
    const look = c['minecraft:behavior.look_at_player'], follow = c['minecraft:behavior.follow_mob'], tempt = c['minecraft:behavior.tempt'];
    m.look = !!look;
    m.lookDistance = numeric(look?.look_distance,m.lookDistance);
    m.followMob = !!follow;
    if (typeof follow?.preferred_actor_type==='string') m.followType = follow.preferred_actor_type;
    m.followFamily = families(follow?.filters).join(', ');
    m.tempt = !!tempt;
    m.temptItem = itemId(tempt?.items,m.temptItem);
    const nearest = c['minecraft:behavior.nearest_attackable_target'], avoid = c['minecraft:behavior.avoid_mob_type'];
    const enemies = asList(nearest?.entity_types), threats = asList(avoid?.entity_types);
    const enemyTags = enemies.flatMap(x=>families(x?.filters)), threatTags = threats.flatMap(x=>families(x?.filters));
    m.attackPlayer = enemyTags.includes('player');
    const mobs = enemyTags.filter(tag=>tag!=='player');
    m.attackMobs = mobs.length>0;
    if (mobs.length) m.attackFamilies = mobs.join(', ');
    m.retaliate = !!c['minecraft:behavior.hurt_by_target'];
    m.flee = threatTags.length>0;
    if (m.flee) m.fleeFamilies = threatTags.join(', ');
    m.damage = numeric((c['minecraft:attack'] ?? pet['minecraft:attack'])?.damage,m.damage);
    m.attackSpeed = numeric((c['minecraft:behavior.melee_attack'] ?? pet['minecraft:behavior.melee_attack'])?.cooldown_time,m.attackSpeed);
    const detection = (c['minecraft:follow_range'] ?? pet['minecraft:follow_range'])?.value ??
      enemies[0]?.max_dist ?? nearest?.within_radius ?? threats[0]?.max_dist ?? follow?.search_range ?? tempt?.within_radius;
    m.detection = numeric(detection,m.detection);
    const tame = wild['minecraft:tameable'] ?? c['minecraft:tameable'];
    m.tameable = !!tame;
    m.tameItem = itemId(tame?.tame_items,m.tameItem);
    m.tameChance = numeric(tame?.probability,m.tameChance);
    m.followOwner = !!(pet['minecraft:behavior.follow_owner'] || c['minecraft:behavior.follow_owner']);
    m.defendOwner = !!(pet['minecraft:behavior.owner_hurt_by_target'] || c['minecraft:behavior.owner_hurt_by_target']);
    m.sit = !!(pet['minecraft:sittable'] || c['minecraft:sittable']);
    const food = c['minecraft:healable'], breeding = adult['minecraft:breedable'] ?? c['minecraft:breedable'];
    m.feed = !!food;
    m.feedItem = itemId(food?.items,m.feedItem);
    m.heal = numeric(asList(food?.items)[0]?.heal_amount,m.heal);
    m.breed = !!breeding;
    m.breedItem = itemId(breeding?.breed_items,m.breedItem);
    const reaction = asList(c['minecraft:interact']?.interactions).find(i=>i?.on_interact?.event===prefix+'react');
    m.interact = !!reaction && !!d.properties?.[prefix+'interaction'];
    const held = asList(reaction?.on_interact?.filters?.all_of).find(f=>f?.test==='has_equipment');
    m.interactItem = itemId(held?.value,m.interactItem);
    // Templates are starting points only. No private marker is written to the pack.
    const originalGolem = tags[0]===String(d.identifier).split(':')[1] && tags.includes('mob') && m.width===0.625 && m.height===1;
    m.template = originalGolem || tags.includes('golem') ? 'golem' :
      m.mode==='swim' ? 'aquatic' : m.mode==='fly' ? 'flying' :
      tags.includes('decoration') ? 'decoration' : m.defendOwner ? 'companion' :
      m.tameable ? 'pet' : m.attackPlayer ? 'hostile' : tags.includes('animal') ? 'peaceful' : 'blank';
    return m;
  }

  globalThis.SuperiorEntityRules = Object.freeze({templates,fields,dimension,decimal,defaults,format,issues,build,read});
})();
