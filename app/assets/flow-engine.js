// Bridge Mobile · IMe · GPL-3.0. Script API stable @minecraft/server 2.12.0.
// See https://learn.microsoft.com/minecraft/creator/scriptapi/minecraft/server/worldafterevents
(() => {
'use strict';
const tr=globalThis.BridgeLocale?.text||(s=>s);

const signals = {
  spawn:    ['playerSpawn', 'player'],
  break:    ['playerBreakBlock', 'player'],
  use:      ['itemUse', 'source'],
  hit:      ['entityHitEntity', 'damagingEntity'],
  interact: ['playerInteractWithBlock', 'player'],
  hurt:     ['entityHurt', 'hurtEntity'],
  sneak:    ['playerButtonInput', 'player'],
  packSettingChange: ['packSettingChange', null]
};
const conditions = new Set(['item','block','tag','night','health','crouch','cooldown','compare','setting']);
const actions = new Set(['message','bar','xp','effect','sound','particle','give','wait','change','addTag','removeTag']);
const effects = ['night_vision','speed','strength','regeneration','jump_boost','invisibility','slow_falling','fire_resistance'];
const sounds = ['random.orb','random.levelup','note.pling','random.pop'];
const particles = ['minecraft:basic_flame_particle','minecraft:heart_particle','minecraft:totem_particle'];
const validId = s => typeof s === 'string' && /^n[0-9]{1,5}$/.test(s);
const text = (s,n) => typeof s === 'string' && !!s.trim() && s.length <= n;
const matches = (s,re) => typeof s === 'string' && re.test(s);
const integer = (x,a,b) => Number.isInteger(x) && x >= a && x <= b;
const literal = s => JSON.stringify(s).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
function fail(message,node) {
  const error = new Error(message);
  if (validId(node?.id)) error.nodeId = node.id;
  throw error;
}
function ports(n) {
  if (n?.type === 'repeat') return ['body','next'];
  return conditions.has(n?.type) ? ['next','otherwise'] : ['next'];
}
// Keep project references separate from structural validation. A draft or a
// template can still be reopened and repaired after a setting was renamed.
const usesSetting = n => n?.type === 'setting' || n?.type === 'readSetting' ||
  n?.type === 'event' && n.event === 'packSettingChange';
const settingNodes = f => Array.isArray(f?.nodes) ? f.nodes.filter(usesSetting) : [];
const comparison = {gte:'>=',lte:'<=',eq:'==='};
function settingError(n, settings) {
  if (!usesSetting(n)) return '';
  const found = (Array.isArray(settings)?settings:[]).filter(s=>s?.name === n.setting && s?.type !== 'label');
  if (found.length !== 1 || found[0].type !== n.kind)
    return tr('Elige otra configuración del paquete de comportamiento. ') + n.setting;
  if (n.type !== 'setting') return '';
  const s = found[0];
  if (n.kind === 'slider' && (n.amount < s.min || n.amount > s.max))
    return tr('Elige un valor dentro del intervalo. ') + s.min + ' – ' + s.max;
  if (['multiselect','dropdown'].includes(n.kind) && (!Array.isArray(s.options) || !s.options.some(opt=>opt?.name === n.value)))
    return tr('Esta opción ya no existe. Elige otra. ') + n.value;
  return '';
}
function validateSettings(flow, settings) {
  for (const n of settingNodes(flow)) {
    const message = settingError(n, settings);
    if (message) fail(message,n);
  }
}
function checkFields(n) {
  if (!n || typeof n !== 'object') fail(tr('Elige un paso válido.'));
  const {type,value,amount,seconds} = n;
  const check = (ok,msg) => { if (!ok) fail(msg,n) };
  if (usesSetting(n)) {
    check(text(n.setting,257) && (globalThis.PackRules?.id(n.setting) ??
      matches(n.setting,/^[a-z0-9_.-]+:[a-z0-9_.-]+$/)) &&
      ['toggle','slider','dropdown','multiselect'].includes(n.kind),tr('Elige una configuración del paquete de comportamiento.'));
  }
  switch (type) {
    case 'event':
      check(typeof n.event === 'string' && Object.hasOwn(signals,n.event),tr('Elige cuándo se activa el evento.'));
      break;
    case 'setting':
      if (n.kind === 'toggle') check(['on','off'].includes(value),tr('Elige una opción.'));
      else if (n.kind === 'slider')
        check(Number.isFinite(amount) && typeof n.op === 'string' && Object.hasOwn(comparison,n.op),tr('Elige una comparación y un número.'));
      else check(text(value,256) && !/[\x00-\x1f]/.test(value),tr('Elige una opción.'));
      break;
    case 'readSetting':
      check(['toggle','slider'].includes(n.kind),tr('Elige un interruptor o un valor numérico.'));
      check(matches(n.key,/^[a-z][a-z0-9_]{0,31}$/),tr('Empieza la variable con una letra y usa hasta 32 minúsculas sin tildes, números o guion bajo.'));
      break;
    case 'message': case 'bar':
      check(text(n.message,130),tr('Escribe el mensaje para el jugador en un máximo de 130 caracteres.'));
      break;
    case 'item': case 'block': case 'give':
      check(matches(value,/^[a-z0-9_.-]{1,128}:[a-z0-9_./-]{1,128}$/),
        type === 'block' ? tr('Elige un bloque o escribe su ID, por ejemplo minecraft:stone.') : tr('Elige un objeto o escribe su ID, por ejemplo minecraft:diamond.'));
      if (type === 'give') check(integer(amount,1,64),tr('Elige entre 1 y 64 objetos.'));
      break;
    case 'tag': case 'addTag': case 'removeTag':
      check(matches(value,/^[a-zA-Z0-9_.:-]{1,64}$/),tr('La etiqueta admite hasta 64 letras sin tildes, números, puntos, guiones o dos puntos.'));
      break;
    case 'night': case 'crouch': break;
    case 'health':
      check(Number.isFinite(amount) && amount >= 1 && amount <= 1000,tr('Elige entre 1 y 1000 puntos de vida.'));
      break;
    case 'cooldown':
      check(integer(seconds,1,3600),tr('El tiempo de reutilización debe ser de 1 a 3600 segundos enteros.'));
      break;
    case 'change': case 'compare':
      check(matches(n.key,/^[a-z][a-z0-9_]{0,31}$/),tr('Empieza la variable con una letra y usa hasta 32 minúsculas sin tildes, números o guion bajo.'));
      check((type === 'compare' ? ['gte','lte','eq'] : ['set','add','sub','mul']).includes(n.op),tr('Elige la operación de la variable.'));
      check(integer(amount,-1000000,1000000),tr('Usa un número entero entre −1 000 000 y 1 000 000.'));
      break;
    case 'xp':
      check(integer(amount,1,20),tr('Elige entre 1 y 20 puntos de experiencia.'));
      break;
    case 'effect':
      check(effects.includes(value),tr('Elige el efecto que recibirá el jugador.'));
      check(integer(seconds,1,600),tr('El efecto debe durar de 1 a 600 segundos enteros.'));
      check(integer(n.level,1,5),tr('Elige un nivel de efecto del 1 al 5.'));
      break;
    case 'sound':
      check(sounds.includes(value),tr('Elige un sonido de la lista.'));
      break;
    case 'particle':
      check(particles.includes(value),tr('Elige una partícula de la lista.'));
      break;
    case 'wait':
      check(integer(seconds,1,60),tr('Elige una espera de 1 a 60 segundos enteros.'));
      break;
    case 'repeat':
      check(integer(amount,2,10),tr('Elige entre 2 y 10 repeticiones.'));
      break;
    case 'call':
      check(validId(n.key),tr('Elige una secuencia de acciones.'));
      break;
    default: fail(tr('Este nodo no está disponible. Elige otro.'),n);
  }
  return true;
}
function validate(flow) {
  if (flow?.v !== 1 || !Array.isArray(flow.nodes)) fail(tr('Abre un evento válido o elige una plantilla.'));
  const {nodes,functions=[]} = flow;
  if (!nodes.length || nodes.length > 40) fail(tr('Cada evento admite de 1 a 40 nodos.'));
  if (!Array.isArray(functions) || functions.length > 8) fail(tr('Cada evento admite hasta 8 secuencias propias.'));
  const groups = new Map(), map = new Map();
  for (const f of functions) {
    if (!validId(f?.id) || groups.has(f.id) || !text(f.name,56)) fail(tr('Dale un nombre de hasta 56 caracteres a cada secuencia y evita identificadores repetidos.'));
    if (!Array.isArray(f.steps) || !integer(f.steps.length,1,8)) fail(tr('Una secuencia necesita de 1 a 8 acciones.'));
    for (const [i,step] of f.steps.entries()) {
      try {
        if (!actions.has(step?.type) || step.type === 'wait' || ['next','body','otherwise'].some(p=>step[p]!=null))
          fail(tr('Dentro de una secuencia usa solo acciones consecutivas, sin esperas ni conexiones.'));
        checkFields(step);
      } catch (e) {
        const usage = nodes.find(n=>n?.type === 'call' && n.key === f.id);
        fail(e.message+tr(' Revisa el paso ')+(i+1)+tr(' de «')+f.name+'».',usage);
      }
    }
    groups.set(f.id,f.steps);
  }
  let root;
  for (const n of nodes) {
    if (!validId(n?.id) || map.has(n.id)) fail(tr('Cada nodo necesita un identificador único.'),n);
    // Very large finite coordinates in an imported graph can swallow a whole
    // node-width offset, preventing automatic placement from ever advancing.
    if (![n.x,n.y].every(v=>Number.isFinite(v) && Math.abs(v) <= 1e9))
      fail(tr('Pulsa Ordenar en Nodos para volver a colocar los pasos en el lienzo.'),n);
    map.set(n.id,n);
    checkFields(n);
    if (n.type === 'event') {
      if (root) fail(tr('Solo puede haber un inicio. Crea otro evento para usar dos.'),n);
      root = n;
    }
    if (n.type === 'call' && !groups.has(n.key)) fail(tr('Selecciona una secuencia que exista en este evento.'),n);
  }
  if (!root) fail(tr('Añade un inicio al evento.'));
  for (const n of nodes) {
    const allowed = ports(n);
    for (const p of ['next','otherwise','body']) {
      if (n[p] == null) continue;
      if (!allowed.includes(p)) fail(tr('Hay una conexión que no corresponde a este nodo. Vuelve a conectarlo.'),n);
      if (!map.has(n[p])) fail(tr('La conexión apunta a un nodo que ya no existe. Elige otro destino.'),n);
    }
    if (n.type === 'event' && !n.next) fail(tr('Conecta el inicio con una acción o una condición.'),n);
    if (n.type === 'block' && !['break','interact'].includes(root.event))
      fail(tr('Para comprobar un bloque, elige romper un bloque o interactuar con él al inicio.'),n);
    if (n.type === 'repeat' && !n.body) fail(tr('Conecta la acción que quieres repetir.'),n);
    if (conditions.has(n.type) && !n.next && !n.otherwise) fail(tr('Conecta al menos una salida de la condición, Sí o No.'),n);
  }

  // Each component tracks the worst possible cost of one path. Memoize
  // joins so a graph with many diamonds does not require exponential work.
  const active = new Set(), owners = new Map(), memo = new Map();
  const limits = [400,256,600], over = [];
  function visit(id,owner) {
    if (id == null) return [0,0,0];
    const n = map.get(id);
    if (active.has(id)) fail(tr('El recorrido vuelve a un nodo anterior. Quita esa conexión y usa Repetir.'),n);
    if (memo.has(id)) {
      if (owners.get(id) !== owner) fail(tr('La parte que se repite debe terminar sin conectarse al resto. Usa la otra salida para continuar.'),n);
      return memo.get(id);
    }
    active.add(id);
    owners.set(id,owner);
    const cost = [1,0,0]; // executed nodes, item count, seconds waiting
    const steps = n.type === 'call' ? groups.get(n.key) : [n];
    if (n.type === 'call') cost[0] += steps.length;
    for (const s of steps) {
      if (s.type === 'give') cost[1] += s.amount;
      if (s.type === 'wait') cost[2] += s.seconds;
    }
    if (n.type === 'repeat') {
      if (owner) fail(tr('Termina una repetición antes de iniciar otra.'),n);
      const body = visit(n.body,n.id);
      body.forEach((value,i)=>{ cost[i] += value*n.amount });
    }
    const yes = visit(n.next,owner), no = visit(n.otherwise,owner);
    yes.forEach((value,i)=>{ cost[i] += Math.max(value,no[i]) });
    // Highlight the first repeat or action making a path too expensive.
    cost.forEach((value,i)=>{ if (value > limits[i] && !over[i]) over[i] = n });
    active.delete(id);
    memo.set(id,cost);
    return cost;
  }
  const [steps,items,seconds] = visit(root.id,null);
  for (const n of nodes) if (!memo.has(n.id)) fail(tr('Hay un nodo suelto. Conéctalo al inicio o elimínalo.'),n);
  if (!nodes.some(n=>n.type === 'call' || n.type === 'readSetting' || (actions.has(n.type) && n.type !== 'wait')))
    fail(tr('Añade una acción para que el evento tenga un resultado.'),map.get(root.next));
  if (over[0]) fail(tr('Un recorrido puede llegar a ')+steps+tr(' pasos. Reduce las repeticiones o secuencias hasta ')+limits[0]+tr(' pasos por activación.'),over[0]);
  if (over[1]) fail(tr('Un recorrido puede entregar ')+items+tr(' objetos. Reduce las entregas a ')+limits[1]+tr(' objetos o menos por activación.'),over[1]);
  if (over[2]) fail(tr('Un recorrido puede acumular ')+seconds+tr(' s. Reduce las esperas a un máximo de 10 minutos por activación.'),over[2]);
  return true;
}

function build(o) {
  validate(o?.flow);
  const {nodes,functions=[]} = o.flow;
  const root = nodes.find(n=>n.type === 'event');
  const [signal,source] = signals[root.event];
  const groups = functions.filter(f=>nodes.some(n=>n.type==='call' && n.key===f.id));
  const types = new Set([...nodes,...groups.flatMap(f=>f.steps)].map(n=>n.type));
  const has = type => types.has(type);
  const timed = has('wait') || has('cooldown');
  const variable = has('change') || has('compare');
  const changeEvent = root.event === 'packSettingChange';
  const reads = has('setting') || has('readSetting');
  // Keep pre-settings scripts byte-identical so older backup cards can reopen.
  const typed = reads || changeEvent;
  if ((variable || has('readSetting')) && !matches(o.namespace,/^[a-z][a-z0-9_]{0,47}$/)) fail(tr('Comprueba el prefijo del proyecto para guardar las variables.'));
  const itemSource = {
    break: 'event.itemStackBeforeBreak',
    interact: 'event.beforeItemStack',
    use: 'event.itemStack'
  }[root.event];
  const imports = ['world'];
  if (root.event === 'sneak') imports.push('InputButton','ButtonState');
  if (source === 'damagingEntity' || source === 'hurtEntity') imports.push('Player');
  if (has('item') && !itemSource) imports.push('EquipmentSlot');
  if (has('give')) imports.push('ItemStack');
  if (timed) imports.push('system');

  // Only fixed syntax, checked numbers, internal node IDs and JSON string
  // literals reach the generated source. The game never evaluates user code.
  const lines = ['import { '+imports.join(', ')+' } from "@minecraft/server";',''];
  const emit = (...args) => lines.push(...args);
  const key = n => literal(o.namespace+':flow.'+n.key);
  function action(n) {
    switch (n.type) {
      case 'message': return 'player.sendMessage('+literal(n.message)+');';
      case 'bar': return 'player.onScreenDisplay.setActionBar('+literal(n.message)+');';
      case 'xp': return 'player.addExperience('+n.amount+');';
      case 'effect': return 'player.addEffect('+literal('minecraft:'+n.value)+', '+(n.seconds*20)+', { amplifier: '+(n.level-1)+' });';
      case 'sound': return 'player.playSound('+literal(n.value)+');';
      case 'particle': return 'player.dimension.spawnParticle('+literal(n.value)+', player.location);';
      case 'addTag': case 'removeTag': return 'player.'+n.type+'('+literal(n.value)+');';
      case 'give': return 'give(player, '+literal(n.value)+', '+n.amount+');';
      case 'call': return 'task_'+n.key+'(player);';
      case 'change': {
        const op = {add:'+',sub:'-',mul:'*'}[n.op];
        const expr = n.op === 'set' ? String(n.amount) : 'readNumber(player, '+key(n)+') '+op+' ('+n.amount+')';
        return 'player.setDynamicProperty('+key(n)+', Math.max(-1000000, Math.min(1000000, '+expr+')));';
      }
      default: fail(tr('Falta elegir la acción.'),n);
    }
  }
  function test(n) {
    switch (n.type) {
      case 'setting': {
        const ref = 'setting';
        if (n.kind === 'toggle') return ref+' === '+(n.value === 'on');
        if (n.kind === 'slider') return ref+' '+comparison[n.op]+' '+n.amount;
        if (n.kind === 'multiselect') return ref+'.includes('+literal(n.value)+')';
        return ref+' === '+literal(n.value);
      }
      case 'item': return 'itemId === '+literal(n.value);
      case 'block': return 'blockId === '+literal(n.value);
      case 'crouch': return 'player.isSneaking';
      case 'night': return 'isNight()';
      case 'tag': return 'player.hasTag('+literal(n.value)+')';
      case 'health': return (typed?'(player.getComponent("minecraft:health")?.currentValue ?? Infinity)':'player.getComponent("minecraft:health")?.currentValue')+' <= '+n.amount;
      case 'compare': return 'readNumber(player, '+key(n)+') '+({gte:'>=',lte:'<=',eq:'==='}[n.op])+' '+n.amount;
      case 'cooldown': return 'ready(session, '+literal(n.id)+', '+(n.seconds*20)+')';
      default: fail(tr('Falta elegir la condición.'),n);
    }
  }
  if (has('night')) emit(
    'function isNight() {',
    '  const time = world.getTimeOfDay();',
    '  return time >= 13000 && time < 23000;',
    '}','');
  const playerDoc='@param {import("@minecraft/server").Player} player';
  if (typed && variable) emit('/** '+playerDoc+' @param {string} key */');
  if (variable) emit(
    'function readNumber(player, key) {',
    '  const value = player.getDynamicProperty(key);',
    typed?'  return typeof value === "number" && Number.isFinite(value) ? value : 0;':'  return Number.isFinite(value) ? value : 0;',
    '}','');
  if (typed && has('give')) emit('/** '+playerDoc+' @param {string} id @param {number} amount */');
  if (has('give')) emit(
    'function give(player, id, amount) {',
    '  while (amount > 0) {',
    '    const stack = new ItemStack(id, 1);',
    '    const size = Math.min(amount, stack.maxAmount);',
    '    stack.amount = size;',
    '    const extra = player.addItem(stack);',
    '    if (extra) player.dimension.spawnItem(extra, player.location);',
    '    amount -= size;',
    '  }',
    '}','');
  if (timed) {
    if (typed) emit('/** @type {Map<string, { '+[has('wait')&&'pending: Set<number>',has('cooldown')&&'until: Map<string, number>'].filter(Boolean).join(', ')+' }>} */');
    emit('const sessions = new Map();',
      'world.afterEvents.playerLeave.subscribe(({ playerId }) => {');
    if (has('wait')) emit('  for (const handle of sessions.get(playerId)?.pending ?? []) system.clearRun(handle);');
    emit('  sessions.delete(playerId);','});','');
  }
  if (typed && has('cooldown')) emit('/** @param {{ until: Map<string, number> }} session @param {string} key @param {number} ticks */');
  if (has('cooldown')) emit(
    'function ready(session, key, ticks) {',
    '  const now = system.currentTick;',
    typed?'  if (now < (session.until.get(key) ?? 0)) return false;':'  if (now < session.until.get(key)) return false;',
    '  session.until.set(key, now + ticks);',
    '  return true;',
    '}','');
  for (const f of groups) {
    emit('// '+literal(f.name));
    if (typed) emit('/** '+playerDoc+' */');
    emit('function task_'+f.id+'(player) {');
    for (const step of f.steps) emit('  '+action(step));
    emit('}','');
  }
  if (changeEvent) {
    // The beta signal has no actor. Run the same graph independently for
    // each online player and use the value captured by this change event.
    emit('world.afterEvents.packSettingChange.subscribe(event => {',
         '  if (event.settingName !== '+literal(root.setting)+') return;');
    if (reads) emit('  const settings = { ...world.getPackSettings(), [event.settingName]: event.settingValue };');
    emit('  for (const player of world.getAllPlayers()) activate(player'+(reads?', settings':'')+');',
         '});','','/** '+playerDoc+(reads?' @param {ReturnType<typeof world.getPackSettings>} settings':'')+' */',
         'function activate(player'+(reads?', settings':'')+') {');
  } else emit('world.afterEvents.'+signal+'.subscribe(event => {');
  if (root.event==='spawn') emit('  if (!event.initialSpawn) return;');
  if (root.event==='interact') emit('  if (!event.isFirstEvent) return;');
  if (root.event==='sneak') emit('  if (event.button !== InputButton.Sneak || event.newButtonState !== ButtonState.Pressed) return;');
  if (imports.includes('Player')) {
    // Capture the narrowed Player type for the delayed callback as well.
    emit('  const actor = event.'+source+';',
         '  if (!(actor instanceof Player)) return;',
         '  const player = actor;');
  } else if (!changeEvent) emit('  const player = event.'+source+';');
  emit('  if (!player.isValid) return;');
  if (reads && !changeEvent) emit('  const settings = world.getPackSettings();');
  // Snapshot the original item/block while the event is available, before
  // any delayed operation. Player state such as health stays live.
  if (has('item')) {
    const held = itemSource || 'player.getComponent("minecraft:equippable")?.getEquipment(EquipmentSlot.Mainhand)';
    emit('  const itemId = '+held+'?.typeId;');
  }
  if (has('block')) emit('  const blockId = '+(root.event==='break'?'event.brokenBlockPermutation.type.id':'event.block.typeId')+';');
  if (timed) {
    const fields = [has('wait') && 'pending: new Set()',has('cooldown') && 'until: new Map()'].filter(Boolean);
    if (typed) emit('  const session = sessions.get(player.id) ?? { '+fields.join(', ')+' };',
      '  if (!sessions.has(player.id)) sessions.set(player.id, session);');
    else emit('  let session = sessions.get(player.id);',
      '  if (!session) {',
      '    session = { '+fields.join(', ')+' };',
      '    sessions.set(player.id, session);',
      '  }');
    if (has('wait')) emit('  if (session.pending.size >= 16) return;');
  }
  // Use an explicit program counter. A delay can resume inside a repeat
  // without polling, scheduling a tick loop or growing the JS call stack.
  if (typed) emit('  /** @type {string | null} */');
  emit('  let node = '+literal(root.next)+';');
  if (typed && has('repeat')) emit('  /** @type {{remaining: number, body: string, after: string | null} | null} */');
  if (has('repeat')) emit('  let loop = null;');
  emit('  function run() {',
       '    if (!player.isValid) return;',
       '    try {',
       '      while (node'+(has('repeat')?' || loop':'')+') {');
  if (has('repeat')) emit(
    '        if (!node) {',
    '          if (--loop.remaining > 0) node = loop.body;',
    '          else { node = loop.after; loop = null; }',
    '          continue;',
    '        }');
  emit('        switch (node) {');
  const line = s => emit('            '+s);
  for (const n of nodes) {
    if (n === root) continue;
    const next = literal(n.next ?? null);
    emit('          case '+literal(n.id)+': {');
    if (n.type === 'setting' || n.type === 'readSetting') {
      line('const setting = settings['+literal(n.setting)+'];');
      // Stop this activation if a manual manifest change removed the setting
      // or changed its data type. Never silently follow the No branch.
      if(n.kind === 'multiselect') line('if (!Array.isArray(setting)) return;');
      else line('if (typeof setting !== "'+({slider:'number',toggle:'boolean',dropdown:'string'})[n.kind]+'") return;');
    }
    if (conditions.has(n.type)) {
      line('node = '+test(n)+' ? '+next+' : '+literal(n.otherwise ?? null)+';');
    } else if (n.type === 'readSetting') {
      line('player.setDynamicProperty('+key(n)+', Number(setting));');
      line('node = '+next+';');
    } else if (n.type === 'repeat') {
      line('loop = { remaining: '+n.amount+', body: '+literal(n.body)+', after: '+next+' };');
      line('node = loop.body;');
    } else if (n.type === 'wait') {
      line('node = '+next+';');
      line('const handle = system.runTimeout(() => {');
      line('  session.pending.delete(handle);');
      line('  run();');
      line('}, '+(n.seconds*20)+');');
      line('session.pending.add(handle);');
      line('return;');
    } else {
      line(action(n));
      line('node = '+next+';');
    }
    if (n.type !== 'wait') line('break;');
    emit('          }');
  }
  emit('          default: return;',
       '        }',
       '      }',
       '    } catch (error) {',
       '      console.warn("[Superior Bridge] Nodo " + node + " · " + error);',
       '    }',
       '  }',
       '  run();',
       changeEvent ? '}' : '});','');
  return lines.join('\n');
}
globalThis.MobileFlowEngine = {build,validate,ports,checkFields,usesSetting,settingNodes,settingError,validateSettings};
})();
