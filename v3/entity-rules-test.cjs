'use strict';
const assert = require('node:assert/strict');
require(require('node:path').resolve(process.argv[2]||'app/assets','entity.js'));
require(require('node:path').resolve(process.argv[2]||'app/assets','bedrock-rules.js'));
require(require('node:path').resolve(process.argv[2]||'app/assets','entity-rules.js'));
const {templates,fields,defaults,format,issues,build,read} = SuperiorEntityRules;
const actor = 'studio:brisa', entity = bp => bp['minecraft:entity'];
const versions = {
  '1.20.80':'1.20.80','1.21.0':'1.21.0','1.21.79':'1.21.0','1.21.80':'1.21.80',
  '1.21.130':'1.21.130','1.26.0':'1.26.0','1.26.10':'1.26.0','1.26.20':'1.26.0',
  '1.26.30':'1.26.30','1.26.60':'1.26.30','1.26.70':'1.26.70','1.27.0':'1.26.70'
};
const checked = (m,target) => {
  const before = JSON.stringify(m), bp = build(m,actor,target);
  assert.equal(JSON.stringify(m),before);
  assert.deepEqual(JSON.parse(JSON.stringify(bp)),bp);
  assert.deepEqual(build(read(bp),actor,target),bp);
  assert.deepEqual(SuperiorBedrock.inspect(bp).filter(x=>x.level==='error'),[]);
  const {description,components,component_groups:groups={},events={}} = entity(bp);
  assert.equal(description.identifier,actor);
  // Check that every reference points to a declared event, property or group.
  const visit = node => {
    if (!node || typeof node!=='object') return;
    if (node.event) assert.ok(Object.hasOwn(events,node.event),node.event);
    if (node.set_property) for (const name of Object.keys(node.set_property)) assert.ok(description.properties[name].client_sync);
    if (Array.isArray(node.component_groups)) for (const name of node.component_groups) assert.ok(Object.hasOwn(groups,name),name);
    for (const child of Object.values(node)) visit(child);
  };
  visit(entity(bp));
  for (const layer of [components,...Object.values(groups)]) {
    for (const [key,value] of Object.entries(layer)) {
      assert.ok(key.startsWith('minecraft:'),key);
      if (key.startsWith('minecraft:behavior.')) assert.ok(Number.isInteger(value.priority) && value.priority>=0,key);
    }
  }
  return entity(bp);
};
assert.deepEqual(templates.map(x=>x.id),['blank','golem','peaceful','hostile','pet','companion','decoration','flying','aquatic']);
assert.equal(new Set(fields.map(f=>f.key)).size,fields.length);
assert.deepEqual(fields.map(f=>f.key).sort(),Object.keys(defaults()).filter(k=>k!=='template').sort());
const pair = values => assert.ok(values.length===2 && values.every(v=>typeof v==='string' && v.length));
let combinations = 0;
for (const {id,label,description} of templates) {
  pair(label);pair(description);
  const m = defaults(id);
  assert.notEqual(m,defaults(id));
  for (const f of fields) {
    pair(f.label);pair(f.help);
    assert.ok(['general','movement','combat','interaction'].includes(f.category));
    if (f.when) assert.equal(typeof f.when(m),'boolean',f.key);
    if (f.type==='number') assert.ok(m[f.key]>=f.min && m[f.key]<=f.max && f.step>0,f.key);
    if (f.options) assert.ok(f.options.includes(m[f.key]));
  }
  for (const [target,expected] of Object.entries(versions)) {
    assert.equal(format(target),expected);
    assert.equal(build(m,actor,target).format_version,expected);
    assert.ok(issues(m,target).every(x=>x.level!=='error'));
    const initial = checked(m,target);
    assert.deepEqual(read(initial),m);
    initial.components['minecraft:health'].max = 0;
    assert.equal(entity(build(m,actor,target)).components['minecraft:health'].max,m.health);
    combinations++;
  }
}

// Exact compatibility with both the motionless and animated versions of the old golem.
for (const speed of [0,0.2,0.5]) {
  const old = MobileEntity.build({id:actor,texture:'copper_block',health:35,speed})['BP/entities/brisa.json'];
  const m = read(old);
  assert.equal(m.template,'golem');
  assert.deepEqual(build(m,actor,old.format_version),old);
  assert.equal(m.pushableByBlock,true);
  assert.equal(m.pushable,speed>0);
}
const brisa = {...defaults('peaceful'),health:18,initial:18,tempt:true};
const peaceful = checked(brisa).components;
assert.deepEqual(peaceful['minecraft:health'],{value:18,max:18});
assert.deepEqual(peaceful['minecraft:behavior.tempt'].items,['minecraft:apple']);
assert.ok(peaceful['minecraft:behavior.random_stroll'].priority>peaceful['minecraft:behavior.tempt'].priority);
assert.ok(!peaceful['minecraft:attack'] && !peaceful['minecraft:behavior.nearest_attackable_target']);

// A supported recipe for every mobility mode and both breeding schemas.
for (const target of Object.keys(versions)) {
  const modern = ['1.26.0','1.26.30','1.26.70'].includes(format(target));
  const split = ['1.26.30','1.26.70'].includes(format(target));
  const m = {...defaults('companion'),breed:true,interact:true,scale:1.25,fireproof:true,feedItem:'minecraft:wheat'};
  const {components:c,component_groups:g,events:e,description:d} = checked(m,target);
  const adult = g['studio:bridge_adult'], child = g['studio:bridge_baby'], tamed = g['studio:bridge_tamed'];
  const breed = adult['minecraft:breedable'];
  assert.equal(!!c['minecraft:pushable_by_entity'],split);
  assert.equal(!!c['minecraft:pushable_by_block'],split);
  assert.equal(!!c['minecraft:pushable'],!split);
  assert.ok(c['minecraft:fire_immune'] && !c['minecraft:attack']);
  assert.ok(tamed['minecraft:attack'] && tamed['minecraft:behavior.owner_hurt_by_target'] && tamed['minecraft:behavior.melee_attack']);
  assert.ok(tamed['minecraft:is_tamed'] && tamed['minecraft:sittable'] && tamed['minecraft:behavior.stay_while_sitting']);
  assert.deepEqual(e['minecraft:entity_spawned'].add.component_groups,['studio:bridge_wild','studio:bridge_adult']);
  assert.deepEqual(e['studio:bridge_tame'].remove.component_groups,['studio:bridge_wild']);
  assert.deepEqual(e['studio:bridge_tame'].add.component_groups,['studio:bridge_tamed']);
  assert.equal(g['studio:bridge_wild']['minecraft:tameable'].tame_event.event,'studio:bridge_tame');
  assert.ok(breed.require_tame && breed.require_full_health && adult['minecraft:behavior.breed']);
  assert.equal(child['minecraft:scale'].value,0.625);
  assert.equal(adult['minecraft:scale'].value,1.25);
  assert.ok(!child['minecraft:breedable'] && child['minecraft:is_baby'] && child['minecraft:ageable']);
  assert.equal(e['minecraft:entity_born'].sequence.length,2);
  assert.equal(!!c['minecraft:offspring'],modern);
  if (modern) {
    assert.deepEqual(c['minecraft:offspring'].offspring_pairs,{[actor]:actor});
    assert.deepEqual(breed.breeds_with,{[actor]:{}});
  } else assert.deepEqual(breed.breeds_with,{mate_type:actor,baby_type:actor,breed_event:{event:'minecraft:entity_born',target:'baby'}});
  const property = 'studio:bridge_interaction';
  assert.deepEqual(d.properties[property],{type:'bool',client_sync:true,default:false});
  const action = c['minecraft:interact'].interactions[0].on_interact;
  assert.equal(action.filters.all_of.find(f=>f.test==='has_equipment').value,m.interactItem);
  assert.equal(e[action.event].set_property[property],true);
  const timer = g[e[action.event].add.component_groups[0]]['minecraft:timer'];
  assert.deepEqual(timer.time,format(target)==='1.26.70'?{min:2,max:2}:2);
  assert.equal(e[timer.time_down_event.event].set_property[property],false);
  const stationary = checked({...m,mode:'still'} ,target).components;
  assert.ok(!stationary['minecraft:movement'] && !stationary['minecraft:behavior.random_stroll'] && !stationary['minecraft:offspring']);
}
for (const [version,value] of [['1.21.0',false],['1.21.80','no'],['1.21.130','no'],['1.26.70','no']]) {
  const actor = checked(defaults('decoration'),version);
  assert.equal(actor.components['minecraft:damage_sensor'].triggers.deals_damage,value);
}
const flight = checked(defaults('flying')).components;
assert.ok(flight['minecraft:can_fly'] && flight['minecraft:movement.fly'] && flight['minecraft:navigation.fly'].can_path_from_air);
assert.ok(flight['minecraft:behavior.random_fly'] && !flight['minecraft:navigation.walk']);
// BDS 1.26.71.1 rejects this member on the movement goal in 1.26.70.
assert.equal(flight['minecraft:navigation.fly'].avoid_damage_blocks,true);
assert.equal(Object.hasOwn(flight['minecraft:behavior.random_fly'],'avoid_damage_blocks'),false);
const swim = checked(defaults('aquatic')).components;
assert.ok(swim['minecraft:navigation.generic'].can_swim && swim['minecraft:underwater_movement']);
assert.ok(swim['minecraft:behavior.random_swim'] && !swim['minecraft:behavior.float']);
assert.equal(swim['minecraft:breathable'].breathes_air,false);
assert.equal(swim['minecraft:breathable'].breathes_water,true);
const follow = {...brisa,followMob:true,followFamily:'cow, sheep',followType:'minecraft:cow'};
assert.throws(()=>build(follow,actor,'1.21.79'));
const following = checked(follow,'1.21.80').components['minecraft:behavior.follow_mob'];
assert.equal(following.preferred_actor_type,'minecraft:cow');
assert.deepEqual(following.filters.any_of.map(f=>f.value),['cow','sheep']);
assert.ok(!checked({...brisa,followMob:true},'1.21.0').components['minecraft:behavior.follow_mob'].filters);
const hostile = checked({...defaults('hostile'),attackMobs:true,attackFamilies:'cow, sheep, cow',flee:true,
  fleeFamilies:'wolf',attackSpeed:0.7,detection:32,damage:8}).components;
const goal = hostile['minecraft:behavior.nearest_attackable_target'];
assert.deepEqual(goal.entity_types[0].filters.any_of.map(f=>f.value),['player','cow','sheep']);
assert.equal(goal.entity_types[0].max_dist,32);
assert.equal(hostile['minecraft:attack'].damage,8);
assert.equal(hostile['minecraft:behavior.melee_attack'].cooldown_time,0.7);
assert.equal(hostile['minecraft:behavior.avoid_mob_type'].entity_types[0].filters.value,'wolf');

const invalid = [
  {family:''},{width:0},{height:-1},{scale:Infinity},{health:0},{health:10,initial:15},
  {initial:1.2},{speed:0},{speed:NaN},{mode:'unknown'},{resistance:1.2},{gravity:'true'},
  {temptItem:'apple'},{temptItem:'bad:../item'},{attackPlayer:true},
  {attackMobs:true,attackFamilies:'player'},{attackMobs:true,attackFamilies:''},
  {attackMobs:true,attackFamilies:'monster',flee:true},{flee:true,fleeFamilies:'player'},
  {followMob:true,followType:'cow'},{followMob:true,detection:2},
  {followMob:true,followFamily:'zombie',flee:true,fleeFamilies:'zombie'},
  {invulnerable:true,retaliate:true},{retaliate:true,damage:0},{retaliate:true,attackSpeed:-1},
  {tameable:true,tameChance:0},{feed:true,heal:-1},{interact:true,interactItem:'minecraft:beef',feed:true}
];
for (const patch of invalid) {
  const model = {...brisa,...patch};
  const faults = issues(model).filter(x=>x.level==='error');
  assert.ok(faults.length,JSON.stringify(patch));
  for (const entry of faults) {
    pair(entry.message);
    if (entry.fix) assert.ok(!issues({...model,...entry.fix}).some(other=>other.message[0]===entry.message[0]),JSON.stringify({patch,entry}));
  }
  assert.throws(()=>build(model,actor));
}
for (const id of ['minecraft:brisa','brisa','user:../x','User:brisa']) assert.throws(()=>build(brisa,id));
for (const target of ['1.20.0','next','1.2',null]) assert.throws(()=>build(brisa,actor,target));
for (const target of ['1.17.0','1.26.10','1.26.20','1.26.61','1.27.0','invalid']) {
  const bp = build({...brisa,initial:100},actor,target,{preserveVersion:true});
  assert.equal(bp.format_version,target);
  if (target.startsWith('1.26')) assert.ok(entity(bp).components['minecraft:pushable_by_entity']);
}
const unknown = build(brisa,actor);
entity(unknown).component_groups = {'sample:disabled':{'minecraft:behavior.hurt_by_target':{},'minecraft:attack':{damage:30}}};
assert.equal(read(unknown).retaliate,false);
console.log('Entity rules passed for '+combinations+' template and target pairs, '+invalid.length+' invalid models and native behavior dependencies.');


// The format, editor and serialized template must agree, even above old caps.
for(const target of Object.keys(versions)){
 const raw={...defaults('peaceful'),width:5.00000375,height:65.0000001,scale:17.0000013};
 const actorData=checked(raw,target);
 assert.deepEqual(read(actorData),raw);
 assert.equal(issues({...raw,width:1e8},target).some(i=>i.level==='error'),false);
 assert.equal(issues({...raw,height:1e8+1},target).some(i=>i.level==='error'),true);
 assert.equal(issues({...raw,scale:1e40},target).some(i=>i.level==='error'),true);
}
for(const input of ['3.75','3,75','３，７５','٣٫٧٥','۳٫۷۵','3.75e0'])
 assert.equal(SuperiorEntityRules.decimal(input),3.75);
for(const bad of ['',' ','-.','1,2,3','Infinity','0xF','4 blocks'])
 assert.ok(Number.isNaN(SuperiorEntityRules.decimal(bad)));
console.log('Dimension validation, locale parsing and precise round trips passed.');