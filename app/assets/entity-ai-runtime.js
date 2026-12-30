// Superior Bridge · IMe and Hirxs · GPL-3.0
// This closed adapter and the simulator's step function are the only code shipped.
// The level supplies world/system. No editor APIs or imported code are evaluated.
export function runActor(world,system,type,graph,step){
 const actors=new Map(), opts=graph.settings, interval=2, homeKey='sb_ai:post';
 const props=new Set(graph.transitions.flatMap(e=>e.conditions.filter(c=>c.type==='property').map(c=>c.key)));
 const watchOwner=graph.transitions.some(e=>e.trigger==='damage'&&e.subject==='owner');
 const safe=(f,d=null)=>{try{return f()}catch{return d}};
 const idOf=e=>safe(()=>e.id,'');
 const valid=e=>safe(()=>e?.isValid,false);
 const lookup=id=>id?safe(()=>world.getEntity(id)):null;
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 const remember=e=>{
  if(!valid(e)||e.typeId!==type||actors.has(e.id))return;
  let home=safe(()=>JSON.parse(e.getDynamicProperty(homeKey)));
  if(!home||home.dim!==e.dimension.id||![home.x,home.y,home.z].every(Number.isFinite)){
   home={...e.location,dim:e.dimension.id};
   e.setDynamicProperty(homeKey,JSON.stringify(home));
  }
  actors.set(e.id,{entity:e,home,memory:{home},last:system.currentTick});
 };
 const lose=id=>{
  if(!id)return;
  for(const r of actors.values())if(r.memory.target===id)r.gone=id;
 };
 const after=world.afterEvents;
 after.entitySpawn.subscribe(e=>remember(e.entity));
 after.entityLoad.subscribe(e=>remember(e.entity));
 after.entityRemove.subscribe(e=>actors.delete(e.removedEntityId));
 after.entityDie.subscribe(e=>{const id=idOf(e.deadEntity);actors.delete(id);lose(id)});
 after.playerLeave.subscribe(e=>lose(e.playerId));
 after.entityHurt.subscribe(e=>{
  const r=actors.get(idOf(e.hurtEntity));
  const attacker=idOf(e.damageSource.damagingEntity);
  if(r){r.attacker=attacker;r.damage=(r.damage||0)+e.damage}
  if(watchOwner&&e.hurtEntity.typeId==='minecraft:player'){
   const player=idOf(e.hurtEntity);
   for(const item of actors.values())if(item.owner===player){
    item.ownerDamage=(item.ownerDamage||0)+e.damage;item.attacker=attacker;
   }
  }
 });
 after.playerInteractWithEntity.subscribe(e=>{
  const r=actors.get(idOf(e.target));if(r){r.player=idOf(e.player);r.interact=true}
 });
 // Reloading scripts can retain already loaded actors. This one-time seed only
 // requests this identifier. Later chunks arrive through entityLoad.
 system.run(()=>{for(const name of ['overworld','nether','the_end']){
  for(const e of safe(()=>world.getDimension(name).getEntities({type}),[]))remember(e);
 }});
 function visible(a,b){
  if(a.dimension.id!==b.dimension.id)return false;
  const p=a.getHeadLocation(),q=b.getHeadLocation(),d=distance(p,q);
  return d<.1||!a.dimension.getBlockFromRay(p,{x:(q.x-p.x)/d,y:(q.y-p.y)/d,z:(q.z-p.z)/d},
   {maxDistance:d-.05,includeLiquidBlocks:false,includePassableBlocks:false});
 }
 function snapshot(a,b){
  if(!valid(b))return null;
  const health=b.getComponent('minecraft:health'),tameable=b.getComponent('minecraft:tameable');
  const owner=tameable?.tamedToPlayerId||'';
  return {id:b.id,type:b.typeId,...b.location,dim:b.dimension.id,alive:(health?.currentValue??1)>0,
   health:health?.currentValue??0,maxHealth:health?.effectiveMax??health?.defaultValue??0,
   visible:a===b||safe(()=>visible(a,b),false),families:b.getComponent('minecraft:type_family')?.getTypeFamilies()||[],
   tags:b.getTags(),tamed:!!tameable?.isTamed,owner,
   item:safe(()=>b.getComponent('minecraft:equippable')?.getEquipment('Mainhand')?.typeId,'')||'',
   properties:Object.fromEntries([...props].map(k=>[k,safe(()=>b.getProperty(k))]))};
 }
 function acquire(a,r){
  const candidates=a.dimension.getEntities({location:a.location,maxDistance:opts.range,families:[opts.family],closest:16});
  for(const b of candidates){
   if(b.id===a.id||b.id===r.gone||!valid(b))continue;
   const mode=safe(()=>b.getGameMode());
   if(mode==='Creative'||mode==='Spectator'||mode==='creative'||mode==='spectator')continue;
   if(graph.preset==='guardian'&&distance(b.location,r.home)>opts.leash)continue;
   if(safe(()=>visible(a,b),false))return b;
  }
 }
 function move(a,point,speed,sign){
  if(!point||point.dim&&point.dim!==a.dimension.id)return;
  const p=a.location,x=point.x-p.x,z=point.z-p.z,d=Math.hypot(x,z);
  if(d<.08)return;
  const dx=sign*x/d,dz=sign*z/d,velocity=a.getVelocity();
  a.setRotation({x:0,y:-Math.atan2(dx,dz)*180/Math.PI});
  if(!a.isOnGround&&!a.isInWater)return;
  // Steer on walkable ground. Leave world collisions to Bedrock. Never teleport
  // through blocked routes. The graph handles stalled progress and retries.
  const ahead=a.dimension.getBlockFromRay({x:p.x,y:p.y+.35,z:p.z},{x:dx,y:0,z:dz},{maxDistance:.75});
  const pace=Math.min(.38,Math.max(.01,(a.getComponent('minecraft:movement')?.currentValue??.2)*speed),d*.4);
  a.applyImpulse({x:dx*pace-velocity.x*.65,z:dz*pace-velocity.z*.65,y:ahead&&a.isOnGround?.42:0});
 }
 function run(r){
  const a=r.entity;
  if(!valid(a))return;
  if(a.dimension.id!==r.home.dim){
   actors.delete(a.id);remember(a);return;
  }
  const self=snapshot(a,a),id=r.memory.target;
  r.owner=self.owner;
  const refs={self:a,owner:lookup(self.owner),attacker:lookup(r.attacker),player:lookup(r.player)};
  if(id)refs.target=lookup(id);
  else if(!r.nextScan||system.currentTick>=r.nextScan){
   refs.target=acquire(a,r);r.nextScan=system.currentTick+4;
  }
  const input={self,damage:r.damage||0,ownerDamage:r.ownerDamage||0,interact:!!r.interact,
   mounted:!!a.getComponent('minecraft:rideable')?.getRiders().length,time:world.getTimeOfDay()};
  for(const role of ['target','attacker','owner','player'])input[role]=snapshot(a,refs[role]);
  if(id&&r.gone===id)input.target={id,alive:false,visible:false};
  const result=step(graph,r.memory,input,Math.max(0,system.currentTick-r.last)/20);
  r.last=system.currentTick;r.damage=0;r.ownerDamage=0;r.interact=false;r.gone='';
  for(const op of result.actions)try{
   const b=refs[op.subject||'self'];
   if(op.type==='return'){move(a,r.home,op.speed??opts.speed,1);continue}
   if(op.type==='wander'){
    if(!r.waypoint||distance(r.waypoint,a.location)<1||system.currentTick>=r.wanderEnd){
     r.waypoint={x:r.home.x+8*Math.random()-4,z:r.home.z+8*Math.random()-4,y:r.home.y};
     r.wanderEnd=system.currentTick+80;
    }
    move(a,r.waypoint,op.speed??opts.speed,1);continue;
   }
   if(op.type==='stop'){if(a.isOnGround)a.clearVelocity();continue}
   if(!valid(b)||b.dimension.id!==a.dimension.id)continue;
   switch(op.type){
    case 'chase':case 'follow':case 'flee':
     if(op.type!=='follow'||distance(a.location,b.location)>opts.reach)
      move(a,b.location,op.speed??opts.speed,op.type==='flee'?-1:1);
     break;
    case 'attack':
     if(a.id!==b.id&&distance(a.location,b.location)<=opts.reach&&visible(a,b))
      b.applyDamage(op.damage??opts.damage,{cause:'entityAttack',damagingEntity:a});
     break;
    case 'particle':b.dimension.spawnParticle(op.value,b.location);break;
    case 'sound':b.dimension.playSound(op.value,b.location);break;
    case 'animation':b.playAnimation(op.value);break;
    case 'event':b.triggerEvent(op.value);break;
   }
  }catch(error){
   // A missing optional effect must not suppress movement or combat.
   if(!r.effectWarning){r.effectWarning=true;console.warn('[Superior Bridge] '+type+' · '+op.type+' · '+String(error))}
  }
 }
 system.runInterval(()=>{
  for(const [id,r] of actors){
   if(!valid(r.entity)){actors.delete(id);continue}
   try{run(r)}catch(e){
    if(!r.warned){r.warned=true;console.warn('[Superior Bridge] '+type+' · '+String(e))}
   }
  }
 },interval);
}
