import {expeditionPlan,spawnParty} from './expedition.js';
import {hitPower,dashPower,trophy,regional} from './relics.js?v=0.122.0';
import {describeStats,itemValue} from './loot.js?v=0.122.0';
import {sideDone,foes,tuneRoute,taskPending,hazards} from './odyssey.js?v=0.125.0';
import {woodland,forestEntry,patrol,wilderness,populate,activate} from './wildwood.js?v=0.125.0';
import {chapter,objective,prepareChapter,clearChapterRoom} from './chapters.js?v=0.125.0';
import {begin,tune,advance,result} from './endgame.js?v=0.122.0';
import {regions,pattern,prepareRegion,applyPlans} from './campaign.js?v=0.124.0';
import {rollGear} from './workshop.js?v=0.122.0';
import {practice,tickSkills,weaponHit} from './discipline.js';
import {paladinImpact} from './paladin.js?v=0.99.5';
import {breakNearby} from './scenery.js?v=0.81.1';
import {flaskArc,flaskLanding,flaskRecipe,flaskRadius} from './alchemist-flask.js?v=0.93.0';
import {lockFlaskTarget} from './alchemist.js?v=0.93.0';
import {SUMMON_DURATION,summonerEnabled,summonerShot,advanceSpiritTurn} from './summoner.js?v=0.99.7';
import {knightStrikePlanted,knightProductionImpact} from './knight-production.js?v=0.75.0';
import {beginCompanionAttack,advanceCompanion,companionShot} from './companion-animation.js?v=0.77.0';
import {advanceLocomotion} from './locomotion.js?v=0.75.0';
import {heroShot,HERO_PROJECTILE_HEIGHT} from './hero-aim.js?v=0.99.7';
import {HERO_KINDS,beginHeroAction,advanceHeroAction} from './hero-animation.js?v=0.75.1';
import {beginKnightAction,advanceKnightAction} from './knight-animation.js?v=0.75.1';
import {knightBladeTip} from './knight-reborn.js?v=0.49.0';
import {knightNorth051Impact} from './knight-north-051.js?v=0.53.1';
import {knightSide053Impact} from './knight-side-053.js?v=0.53.1';
import {CLASSES, ENEMY_DATA, TILE, clamp, distance, normalized, chooseUpgrades} from './data.js?v=0.84.0';
import {generateDungeon, seeded, ROOM_W, ROOM_H} from './dungeon.js?v=0.125.0';
import {saveProgress, buyPermanent, upgradeCost} from './progression.js?v=0.100.0';
import {defaultStatistics,newRunStatistics,recordEnemyKill,recordDamage,finishRunStatistics} from './statistics.js?v=0.21.0';
import {createBossState, updateBoss, startPhaseTwo, isBossInvulnerable, PHASE_TWO_AT} from './boss.js?v=0.84.0';
import {createWardenState} from './warden.js?v=0.25.0';
import {generateItem,equipItem,applyTalents,buyTalent} from './loot.js?v=0.122.0';
import {hasAffix,onDash,beforeHit,afterHit,onHurt,onKill,statusTick} from './affixes.js?v=0.21.0';
import {CHALLENGES,challengeUnlocked,applyRunChallenge,enemyExtraCount,challengeScale,challengeReward,awardAchievements} from './motivation.js?v=0.21.0';
import {validSpecialization,specializationUnlocked,applySpecialization} from './specializations.js?v=0.84.0';
import {enemySteering,hasLineOfSight,findSpawnPosition,findPath} from './navigation.js?v=0.26.0';
import {normalEncounterPlan,pickNormalEnemy} from './encounter-planner.js?v=0.24.0';
import {separateEnemies,flankVector,lockEnemyAim,meleeArcContains,meleeReach,encounterLocked} from './combat-tactics.js?v=0.84.0';
import {towerStage,towerFloorSeed,towerDifficulty,towerWinReward,TOWER_LENGTH} from './tower.js?v=0.17.0';
import {createTowerBossState,applyTowerBossDamage} from './tower-boss.js?v=0.84.0';
import {updateTowerEnemy,towerEnemyDamage,towerRoomHazard} from './tower-enemies.js?v=0.18.0';
import {updateEncounterEnemy,encounterMitigation,rangedEncounterType} from './encounter-enemies.js?v=0.21.0';
import {nextTowerRelic,grantTowerRelic,towerRelicDamage,afterTowerRelicHit,towerRelicKill,towerRelicSave,towerRelicFloor} from './tower-relics.js?v=0.21.0';
import {cappedBossDamage,BOSS_BALANCE} from './combat-balance.js?v=0.15.0';
import {towerFloorProfile,towerEncounterPlan,towerRoomDamage,towerRoomSpeed,towerEnemyWindup,towerEnemyRecovery,towerFirstHazard} from './difficulty-director.js?v=0.18.0';
import {impactStyle} from './visual-impact.js?v=0.28.0';
import {hasSet,hasRunPower,pickRunUpgrades,onBuildDash,onBuildHurt,onBuildHit,buildDamageFactor} from './buildcraft.js?v=0.21.0';

// First contact along a segment, including a target already touching its start.
function contactFraction(x,y,endX,endY,target,radius){
 const dx=endX-x,dy=endY-y,rx=target.x-x,ry=target.y-y;
 const gap=rx*rx+ry*ry-radius*radius;
 if(gap<=0)return 0;
 const length2=dx*dx+dy*dy,along=rx*dx+ry*dy;
 if(!length2||along<=0)return Infinity;
 const discriminant=along*along-length2*gap;
 if(discriminant<0)return Infinity;
 const t=(along-Math.sqrt(discriminant))/length2;
 return t<=1?t:Infinity;
}

export class Game {
 constructor(progress,input,onChange=()=>{}){
  this.progress=progress;this.input=input;this.onChange=onChange;this.mode='menu';
  this.progress.statistics??=defaultStatistics();
  this.dungeon=null;this.player=null;this.enemies=[];this.projectiles=[];this.effects=[];
  this.loot=[];this.runCoins=0;this.clearCount=0;this.time=0;this.camera={x:0,y:0,scale:1,w:960,h:540};
  this.attackSequence=0;this.upgradeChoices=[];this.bossDefeated=false;this.bossMessage='';
  this.runMode='normal';this.endless=false;this.tower=false;this.runSeed=0;this.specialization='standard';this.floorDepth=1;this.shake=0;this.hitstop=0;
  this.hazards=[];this.achievementsEarned=[];this.sound=null;this.libraryKey=false;
  this.towerRelics=[];this.towerRelicHits=0;this.towerRelicKills=0;this.towerPhoenixUsed=false;this.stageStartedAt=0;this.stageHazardClock=9;this.towerNewRecord=false;
  this.runStatistics=null;this.statisticsSaveClock=0;this.exitPortal=null;this.hitsTaken=0;this.shopStock=[];
  this.servantChoice='bat';this.servant=null;this.giant=null;this.puddles=[];this.ambientClock=9;
  this.alchemyAiming=false;this.alchemyTarget=null;this.queuedAlchemyThrow=null;this.alchemyThrowTarget=null;
 }
 notify(){if(this.progress.persist&&this.player&&['inventory','menu'].includes(this.mode))this.saveStatistics();if(this.mode!=='playing'){this.alchemyAiming=false;this.queuedAlchemyThrow=null;if(this.player?.kind==='alchemist')this.player.flaskTarget=null;}this.onChange(this)}
 saveStatistics(){return this.progress.persist?this.progress.persist(this.player,this.forestId?{id:this.forestId,rooms:this.clearCount,boss:this.bossDefeated,elite:this.questDone,step:this.journey?.step,leg:this.journey?.leg,elapsed:this.time,side:!!this.journey&&sideDone(this),returned:this.mode==='victory'&&!!this.journey&&objective(this).done,result:result(this)}:null):saveProgress(this.progress)}
 setServant(id){
  if(this.mode!=='menu'||!['bat','imp','spirit','guardian','ranger'].includes(id))return false;
  this.servantChoice=id==='guardian'?'bat':id==='ranger'?'imp':id;this.notify();return true;
 }
 get standardDungeon(){return !this.tower&&!this.endless&&this.runMode==='normal'}
 setChallenge(id){if(this.mode==='menu'&&challengeUnlocked(this.progress,id)){this.runMode=id;this.notify();return true}return false}
 setEndless(enabled){if(this.mode==='menu'&&(!enabled||this.progress.bossKills>0)){
  this.endless=!!enabled;if(enabled)this.tower=false;this.notify();return true
 }return false}
 setTower(enabled){if(this.mode!=='menu')return false;
  this.tower=!!enabled;if(enabled)this.endless=false;this.notify();return true}
 currentTowerStage(){return towerStage(this.floorDepth)}
 enemySpec(type){return ENEMY_DATA[type]}
 chooseTowerReward(id){
  if(this.mode!=='stageclear'||!['recover','relic','power','sigil'].includes(id)||!this.tower)return false;
  this.advanceFloor();
  if(id==='recover'&&!(this.player.statuses?.rot>0))this.player.hp=Math.min(this.player.maxHp,this.player.hp+Math.ceil(this.player.maxHp*.45));
  if(id==='power')this.player.damage*=1.06;
  if(id==='relic')this.dropGear(this.player.x+24,this.player.y+12,true);
  if(id==='sigil')grantTowerRelic(this);
  this.createEffect('text',this.player.x,this.player.y-105,'ETAGE '+this.floorDepth+' · '+this.currentTowerStage().name,
   this.currentTowerStage().color,1.7);
  this.notify();return true;
 }
 playSound(id){try{this.sound?.(id)}catch{}}
 chooseShop(choice){
  if(this.mode!=='shop')return false;
  if(choice==='leave'){this.mode='playing';this.shopStock=[];this.notify();return true}
  const id=Number(choice);
  if(!Number.isInteger(id)||id<0||id>=this.shopStock.length)return false;
  const offer=this.shopStock[id];
  if(!offer||offer.sold||this.runCoins<offer.price||this.player.inventory.length>=18)return false;
  this.runCoins-=offer.price;offer.sold=true;
  this.player.inventory.push(offer.item);this.logLoot(offer.item,'Kauf');
  this.progress.itemsFound++;
  if(!this.player.equipment[offer.item.slot])equipItem(this.player,offer.item);
  this.playSound('loot');this.notify();return true;
 }
 chooseEvent(choice){
  if(this.mode!=='event'||!this.activeEvent)return false;
  const p=this.player,room=this.activeEvent,kind=room.eventKind;
  if(kind==='forge'){
   if(choice==='reforge'){this.dropGear(p.x+15,p.y+28,true);this.runCoins+=12}
   else if(choice==='repair'&&!(p.statuses?.rot>0))p.hp=Math.min(p.maxHp,p.hp+32);
   else return false;
  }else if(kind==='trial'){
   if(choice==='challenge'){
    room.cleared=false;room.visited=true;room.type='combat';
    this.clearCount=Math.max(0,this.clearCount-1);
    if(this.dungeon.forest)this.dungeon.arena=room;
    this.mode='playing';this.activeEvent=null;this.spawnRoom(room);
    for(const e of this.enemies)if(e.homeRoom===room.id){e.hp=Math.round(e.hp*1.3);e.maxHp=e.hp;e.damage*=1.15}
    this.notify();return true;
   }
   if(choice!=='leave')return false;
   this.runCoins+=15;
  }else if(kind==='library'){
   if(!/^rune[012]$/.test(choice))return false;
   if(Number(choice.slice(-1))===room.runeAnswer){
    this.libraryKey=true;
    this.dropGear(p.x,p.y+24,true);
    this.createEffect('text',p.x,p.y-60,'RÄTSEL GELÖST · SCHLÜSSEL ERHALTEN','#d8c4fa',1.2);
   }else{
    p.hp=Math.max(1,p.hp-16);
    this.runCoins+=8;
    this.createEffect('text',p.x,p.y-60,'FALSCHE RUNE · -16 LP','#f9ab90',1.2);
   }
  }else if(kind==='camp'){
   if(choice==='rest'&&!(p.statuses?.rot>0)){
    p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.38));
    if(this.journey)this.journey.rested=true;
   }
   else if(choice==='scout'){
    const adjacent=new Set([room.id,...room.links]);
    for(const id of [...adjacent])for(const to of this.dungeon.rooms[id].links)adjacent.add(to);
    for(const id of adjacent)if(this.dungeon.rooms[id].type!=='secret')this.dungeon.rooms[id].discovered=true;
   }else if(choice==='trade'&&this.runCoins>=(this.journey?12:35)){
    this.runCoins-=this.journey?12:35;this.dropGear(p.x,p.y+28,true);
   }else return false;
  }else if(kind==='vault'){
   if(choice==='key'&&this.libraryKey)this.libraryKey=false;
   else if(choice==='gold'&&this.runCoins>=60)this.runCoins-=60;
   else if(choice==='force'&&p.hp>35)p.hp-=25;
   else if(choice==='leave'){this.mode='playing';this.activeEvent=null;this.notify();return true}
   else return false;
   this.dropGear(p.x,p.y+28,true);
   this.dropGear(p.x+48,p.y+20,true);
   this.runCoins+=85;
  }else return false;
  this.mode='playing';this.activeEvent=null;this.notify();return true;
 }

 chooseClass(kind){if(CLASSES[kind]){if(this.progress.selectedClass!==kind)this.specialization='standard';this.progress.selectedClass=kind;saveProgress(this.progress);this.notify()}}
 selectSpecialization(id){if(this.mode!=='menu'||!validSpecialization(this.progress.selectedClass,id)||!specializationUnlocked(this.progress,id))return false;this.specialization=id;this.notify();return true}
 purchase(stat){if(buyPermanent(this.progress,stat)){saveProgress(this.progress);this.notify();return true}return false}
 purchaseTalent(kind,id){if(buyTalent(this.progress,kind,id)){saveProgress(this.progress);this.notify();return true}return false}
 toggleInventory(){
  if(this.mode==='playing'){this.mode='inventory';this.notify()}
  else if(this.mode==='inventory'){this.mode='playing';this.notify()}
 }
 equip(id){
  if(this.mode!=='inventory')return false;
  const item=this.player.inventory.find(i=>i.id===id);
  const ok=equipItem(this.player,item);
  if(ok)this.notify();return ok;
 }
 chooseShrine(choice){
  if(this.mode!=='shrine')return false;
  const p=this.player;
  if(choice==='heal'&&!(p.statuses?.rot>0))p.hp=Math.min(p.maxHp,p.hp+Math.ceil(p.maxHp*.42));
  else if(choice==='risk'){
   if(p.hp<=25)return false;
   p.hp-=20;this.dropGear(p.x,p.y+22,true);
  }else if(choice==='power')p.damage*=1.12;
  else return false;
  this.mode='playing';this.notify();return true;
 }
 logLoot(item,where){
  this.lootLog??=[];this.lootLog.unshift({name:item.name,rarity:item.rarity,level:item.level,where,stats:describeStats(item),item});
  if(this.lootLog.length>30)this.lootLog.pop();
 }
 dropGear(x,y,rare=false,bossLoot=false,prize=false){
  const item=this.progress.persist?rollGear(this.random,this.journey?Math.min(10,this.region.id+this.journey.step+Math.floor(this.clearCount/3)+(this.journey.mode===2?1:0)):this.clearCount,this.player.kind,rare,bossLoot,this.player.target||this.journey?.target):generateItem(this.random,this.clearCount,this.player.kind,rare,bossLoot);
  if(this.journey&&(bossLoot||prize||rare&&this.random()<.25))regional(item,this.region.id);
  if(this.rift){
   this.rift.drops++;
   if(['legendary','mythic'].includes(item.rarity))this.rift.legendary++;
  }
  this.loot.push({x,y,type:'gear',item,picked:false});
  this.createEffect('ring',x,y,'#bfa3ff',.7,31);
  return item;
 }
 start(kind=this.progress.selectedClass,seed=(Date.now()>>>0),forestId=null,regionId=0,built=[],contract=null,mission=null){
  this.expedition=mission?expeditionPlan(seed,mission.party??[{id:'local',kind}]):null;
  this.journey=mission?{...chapter(regionId,mission.step,mission.leg,mission.mode),stock:mission.stock,sideActive:mission.sideActive,recycle:mission.recycle??0}:null;
  this.lootLog=[];this.rift=begin(contract);
  this.region=forestId?regions[regionId]:null;this.questDone=false;
  this.forestId=forestId;
  if(!CLASSES[kind])kind='warrior';
  this.progress.selectedClass=kind;saveProgress(this.progress);
  this.floorDepth=1;this.runSeed=seed;this.shake=0;this.hitstop=0;this.hazards=[];this.achievementsEarned=[];this.libraryKey=false;
  this.towerRelics=[];this.towerRelicHits=0;this.towerRelicKills=0;this.towerPhoenixUsed=false;this.stageStartedAt=0;this.stageHazardClock=8;this.towerNewRecord=false;
  this.dungeon=this.journey?.targets?woodland(seed,this.journey,mission.continuation):generateDungeon(seed,this.tower?{tower:true,biome:this.currentTowerStage().biome,floor:this.floorDepth}:{forest:!!forestId,chapterSize:this.journey?.size,act:this.journey?.region,chapter:this.journey?.step});this.random=seeded(seed^0xa5b4c382);
  if(this.region&&!this.dungeon.forest)prepareRegion(this.dungeon,this.region);
  if(this.journey){this.spawns=spawnParty(this.expedition,this.dungeon);if(!this.dungeon.forest)prepareChapter(this)}else this.spawns=[];
  if(this.rift){
   for(const room of this.dungeon.rooms){
    if(room.type==='combat'&&this.rift.goal===2)room.discovered=true;
    if(room.type==='elite'&&this.rift.goal===3)room.roomLabel='VORPOSTEN';
   }
   if(seed%4===0)this.dungeon.rooms.find(r=>r.type==='combat').hoard=true;
  }
  for(const id of this.dungeon.rooms[0].links)if(this.dungeon.rooms[id].type!=='secret')this.dungeon.rooms[id].discovered=true;
  const base=CLASSES[kind],bonus=this.progress.upgrades;
  const spawn=this.spawns[0]??this.dungeon.start;
  this.player={x:spawn.x,y:spawn.y,radius:14,kind,
   maxHp:base.hp+bonus.vitality*12,hp:base.hp+bonus.vitality*12,
   speed:base.speed,damage:base.damage*(1+bonus.strength*.08),attackDelay:base.cooldown,
   reach:base.range,crit:0,leech:0,guard:0,dashTimer:0,dashCooldown:0,
   dashVector:{x:1,y:0},invulnerable:0,abilityCooldown:0,attackCooldown:0,
   direction:{x:1,y:0},upgradeIds:[],hitCount:0,inventory:[],
   moving:false,attackTimer:0,castTimer:0,hurtTimer:0,walkCycle:0,walkDistance:0,
   comboStep:0,comboTime:0,hunterCharge:0,
   equipment:{weapon:null,armor:null,charm:null,amulet:null,ring1:null,ring2:null},
    statuses:{poison:0,burn:0,stun:0,slow:0,rot:0,mark:0,markSource:null}};
  this.progress.restore?.(this.player);
  if(this.region)applyPlans(this.player,built);
  if(mission){
   const bonus=(mission.shield?6:0)+(mission.patrons?.[0]||0)*2;
   this.player.hp+=bonus;this.player.maxHp+=bonus;
   this.player.speed+=(mission.patrons?.[1]||0)*3;
   this.player.damage+=mission.patrons?.[2]||0;
  }
  if(mission?.meal){this.player.hp+=15;this.player.maxHp+=15}
  applyTalents(this.player,this.progress);
  applySpecialization(this.player,specializationUnlocked(this.progress,this.specialization)?this.specialization:'standard');
  applyRunChallenge(this,this.runMode);
  this.mode='playing';this.enemies=[];this.projectiles=[];this.effects=[];this.loot=[];
  this.runCoins=0;this.clearCount=0;this.time=0;this.bossDefeated=false;this.exitPortal=null;this.hitsTaken=0;this.shopStock=[];this.upgradeChoices=[];this.bossMessage='';this.giant=null;this.puddles=[];
  this.runStatistics=newRunStatistics(kind,this.rift?'Rangportal':this.tower?'Turm':this.endless?'Endlos':'Dungeon');
  this.statisticsSaveClock=0;this.ambientClock=9;
  this.alchemyAiming=false;this.alchemyTarget=null;this.queuedAlchemyThrow=null;this.alchemyThrowTarget=null;
  if(kind==='alchemist')this.player.flaskRecipe=flaskRecipe(this.attackSequence);
  this.servant=kind==='summoner'?{kind:this.servantChoice,x:this.player.x-30,y:this.player.y-30,radius:11,cooldown:0,healClock:0,direction:{x:0,y:1},appearanceElapsed:0,visualTime:0,friendly:true,path:[],pathClock:0,stuckClock:0}:null;
  if(this.servant&&summonerEnabled()){
   this.player.summonElapsed=0;
   this.player.summonDirection=normalized(this.servant.x-this.player.x,this.servant.y-this.player.y);
  }
  if(this.journey)populate(this);
  this.camera.x=this.player.x-this.camera.w/2;this.camera.y=this.player.y-this.camera.h/2;
  this.playSound('start');
  this.notify();
 }
 move(entity,dx,dy,r=entity.radius){
  const oldX=entity.x,oldY=entity.y;
  const seal=!entity.friendly&&(encounterLocked(this)||this.journey&&this.dungeon.rooms.some(r=>r.task&&r.visited&&!r.cleared));
  if(this.dungeon.canMove(entity.x+dx,entity.y,r,seal))entity.x+=dx;
  if(this.dungeon.canMove(entity.x,entity.y+dy,r,seal))entity.y+=dy;
  if(entity!==this.player){
   const x=entity.x-oldX,y=entity.y-oldY,travel=Math.hypot(x,y);
   if(travel>.01){
    entity.moving=true;entity.moveX=x;entity.moveY=y;
    entity.lastFacing={x,y};entity.stride=(entity.stride||0)+travel;
   }
  }
 }
 regroupCompanion(companion,room){
  if(!companion||!room)return false;
  const p=this.player;
  // Summoned allies warp through a room threshold together. Otherwise the
  // combat door could close behind the player before they cross it.
  for(const [dx,dy] of [[-45,28],[45,28],[0,-52],[-65,-25],[65,-25],[0,0]]){
   const x=p.x+dx,y=p.y+dy;
   if(this.dungeon.roomAt(x,y)?.id!==room.id||
     !this.dungeon.canMove(x,y,companion.radius,false))continue;
   companion.x=x;companion.y=y;companion.path=[];companion.pathClock=0;
   companion.stuckClock=0;companion.friendly=true;companion.companionAction=null;companion.moving=false;
   this.createEffect('burst',x,y,'#a4dbc8',.28,20);
   return true;
  }
  return false;
 }
 entrance(room){
  if(!room||room.visited)return;
  const localX=this.player.x/TILE-room.gx*ROOM_W;
  const localY=this.player.y/TILE-room.gy*ROOM_H;
  if(!this.dungeon.forest&&(localX<2.8||localX>ROOM_W-2.8||localY<2.8||localY>ROOM_H-2.8))return;
  if(room.type==='boss'&&this.journey?.region===5&&this.dungeon.rooms.filter(v=>v.type==='combat'&&v.cleared).length<this.journey.need){
   if(!room.warned){this.createEffect('text',room.cx,room.cy-70,'Vareks Siegel · Sichere erst die markierten Orte','#ffd277',3);room.warned=true}
   return;
  }
  if(this.dungeon.forest&&!forestEntry(this,room))return;
  room.visited=true;room.discovered=true;
  if(Object.values(this.player.equipment||{}).some(i=>i?.rarity==='mythic'))
   this.player.shield=Math.max(15,this.player.shield||0);
  if(this.servant&&this.dungeon.roomAt(this.servant.x,this.servant.y)?.id!==room.id)
   this.regroupCompanion(this.servant,room);
  if(this.giant&&this.dungeon.roomAt(this.giant.x,this.giant.y)?.id!==room.id)
   this.regroupCompanion(this.giant,room);
  for(const linked of room.links)if(this.dungeon.rooms[linked].type!=='secret')this.dungeon.rooms[linked].discovered=true;
  if(room.type==='start')return;
  if(room.type==='trap'){
   room.cleared=true;this.clearCount++;this.runCoins+=12;
   const spots=[[-100,15],[100,-15],[0,105]];
   for(let i=0;i<spots.length;i++){
    const [dx,dy]=spots[i],x=room.cx+dx,y=room.cy+dy;
    if(!this.dungeon.canMove(x,y,18))continue;
    this.hazards.push({x,y,radius:62,time:1.5+i*.55,maxTime:1.5+i*.55,damage:19+i*4});
   }
   this.createEffect('text',room.cx,room.cy-95,'FALLEN AKTIVIERT · WEICHE AUS!','#f2b47a',1.4);
   this.notify();return;
  }
  if(['library','camp','vault'].includes(room.type)){
   room.cleared=true;this.clearCount++;
   room.eventKind=room.type;this.activeEvent=room;this.mode='event';
   this.playSound('event');this.notify();return;
  }
  if(room.type==='event'){
   room.cleared=true;this.clearCount++;this.activeEvent=room;this.mode='event';
   this.createEffect('ring',room.cx,room.cy,'#9ce6c0',.65,95);
   this.playSound('event');this.notify();return;
  }
  if(room.type==='shrine'){
   room.cleared=true;this.clearCount++;
   this.mode='shrine';this.notify();return;
  }
  if(room.type==='shop'){
   room.cleared=true;this.clearCount++;
   this.shopStock=Array.from({length:3},(_,id)=>{
    const item=(this.progress.persist?rollGear:generateItem)(this.random,this.clearCount,this.player.kind,id===2,false);
    return {id,item,price:this.journey?[5,9,16][id]:35+Math.floor(this.clearCount*7)+(id===2?35:0),sold:false};
   });
   this.mode='shop';this.playSound('shop');this.notify();return;
  }
  if(room.type==='secret'){
   room.cleared=true;this.clearCount++;
   this.runCoins+=55+this.clearCount*8;
   this.dropGear(room.cx,room.cy,true);
   this.createEffect('text',room.cx,room.cy-75,'GEHEIMKAMMER ENTDECKT','#f0d6a2',1.3);
   this.notify();return;
  }
  if(room.type==='treasure'){
   room.cleared=true;this.clearCount++;
   this.dropGear(room.cx,room.cy,true);
   this.createEffect('burst',room.cx,room.cy,'#ffd98e',.7,58);
   this.offerUpgrades();return;
  }
  if(!activate(this,room))this.spawnRoom(room);
  this.notify();
 }
 spawnRoom(room){
  const boss=room.type==='boss';
  if(room.spring)this.createEffect('text',room.cx,room.cy-150,'Befreie die Quelle für 30 % Leben','#74ffbf',2);
  if(room.hoard)this.createEffect('text',room.cx,room.cy-150,'Schatzwache · Bonusbeute','#ffe58c',2);
  const eliteRoom=room.task==='hunt'||room.hoard||room.type==='elite';
  const plan=this.tower?towerEncounterPlan(this.floorDepth,room.type,this.random()):null;
  const floorProfile=this.tower?towerFloorProfile(this.floorDepth):null;
  const normalPlan=!this.tower&&!boss?normalEncounterPlan(room,this.clearCount,this.random()):null;
  if(this.journey&&normalPlan){
   const roster=['mushroom','bulwark','burrower','wraith','sentinel','hexer'];
   normalPlan.biome=foes[this.region.id];
   if(eliteRoom)normalPlan.lead=roster[this.region.id];
   else if(this.journey.step===1)normalPlan.vanguard=roster[this.region.id];
   else if(this.journey.step===2&&room.encounterTier>=2)normalPlan.reinforcements++;
  }
  const pack=room.type==='meadow',wolf=this.dungeon.forest&&[4,5,23].includes(room.id);
  if(pack||wolf){
   normalPlan.lead=normalPlan.vanguard=normalPlan.support='goblin';
   normalPlan.reinforcements=0;
  }
  if(this.dungeon.forest&&room.main&&!this.journey.n){
   normalPlan.initial=room.id+1;
   normalPlan.lead='goblin';normalPlan.vanguard='slime';
  }
  const amount=pack?2:boss?1:this.tower?Math.min(8,plan.initial+enemyExtraCount(this)):
   Math.min(8,normalPlan.initial+enemyExtraCount(this));
  // An escalating second wave is reserved for later normal combat chambers.
  room.normalPlan=normalPlan;
  room.reinforcements=this.dungeon.forest?0:plan?.reinforcements??normalPlan?.reinforcements??0;
  if(this.rift?.goal===3&&room.type==='elite')room.reinforcements=0;
  room.waveTimer=plan?.delay??normalPlan?.delay??0;
  room.waveWarned=false;
  if(this.tower)
   this.stageHazardClock=towerFirstHazard(this.floorDepth)+(boss?1.2:0);
  const variants=room.biome==='fungal'?['mushroom','slime','hexer','assassin','cultist','brute','burrower','chanter']:
   room.biome==='flooded'?['archer','scout','slime','assassin','wraith','hexer','burrower']:
   ['goblin','bulwark','scout','hexer','assassin','sentinel','brute','chanter'];
  const warden=boss&&!this.tower&&(this.region?[1,3,4].includes(this.region.id):this.dungeon.seed%3===2);
  const offsets=[[ -145,-90],[145,90],[140,-90],[-140,90],[0,-100],[0,110],[-150,0],[150,0]];
  const roster=this.tower?this.currentTowerStage().roster:variants;
  const backline=this.tower&&this.floorDepth>=2?
   roster.filter(type=>['archer','scout','hexer','cultist'].includes(type)):[];
  const preferred=room.encounterStyle==='ambush'?'assassin':
   room.encounterStyle==='ranged'?'scout':
   room.encounterStyle==='arcane'?'hexer':
   room.encounterStyle==='fortified'?'bulwark':null;
  for(let i=0;i<amount;i++){
   const type=boss?'boss':!this.tower?
    pickNormalEnemy(normalPlan,i,this.random):
    (i===0?floorProfile.lead:
    i===1&&backline.length?backline[Math.floor(this.random()*backline.length)]:
    i===2&&preferred&&room.type!=='elite'&&roster.includes(preferred)?preferred:
    roster[Math.floor(this.random()*roster.length)]);
   const spec=ENEMY_DATA[type];
   const [ox,oy]=offsets[i%offsets.length];
   // Bosses always materialise at the geometric centre of the boss arena.
   // Ordinary monsters continue to use collision-aware spread-out positions.
   const point=boss?{x:room.cx,y:room.cy}:
    findSpawnPosition(this.dungeon,room,room.cx+ox,room.cy+oy,
     spec.radius,this.player,this.enemies.filter(e=>e.hp>0&&e.homeRoom===room.id));
   const x=point.x,y=point.y;
   const elite=eliteRoom&&i===0;
   const eliteMods=['swift','guardian','arcane','volatile','vampiric'];
   const eliteMod=elite?eliteMods[Math.floor(this.random()*eliteMods.length)]:null;
   // Normal mode gets more complex formations, not disproportionate HP inflation.
   const scale=(1+(this.region?.id||0)*.075+this.clearCount*(this.tower?.075:.10)+
    Math.max(0,this.floorDepth-1)*(this.tower?.115:.23))*
    (elite?2.25:1)*challengeScale(this);
   const hpScale=eliteMod==='guardian'?1.35:1;
   const speedScale=eliteMod==='swift'?1.3:1;
   const floorBossBonus=boss&&this.tower?(this.floorDepth===TOWER_LENGTH?1.8:.88+this.floorDepth*.09):1;
   this.enemies.push({x,y,homeRoom:room.id,type,radius:boss&&this.tower&&this.floorDepth===TOWER_LENGTH?44:elite?spec.radius*1.3:spec.radius,
    hp:Math.round(spec.hp*scale*hpScale*floorBossBonus),maxHp:Math.round(spec.hp*scale*hpScale*floorBossBonus),
    speed:spec.speed*(boss?1:1+this.clearCount*.025)*(elite?1.18:1)*speedScale*
     (this.tower&&!boss?towerRoomSpeed(this.floorDepth):
      !this.tower&&!boss?1+(normalPlan?.tier||0)*.022:1)*challengeScale(this),
    damage:spec.damage*(elite?1.55:1)*(boss?(this.tower?1.10+this.floorDepth*.085:1.18):
     this.tower?towerRoomDamage(this.floorDepth):1+(normalPlan?.tier||0)*.055)*
     challengeScale(this),elite,eliteMod,eliteShot:2,spawnIndex:i,
    cooldown:boss?(this.tower?BOSS_BALANCE.towerOpening:BOSS_BALANCE.normalOpening):
     this.tower?Math.max(.20,.52-this.floorDepth*.036)+i*.12:
      Math.max(.30,.52-(normalPlan?.tier||0)*.035)+i*.09,
    specialCooldown:this.tower?Math.max(.45,1.5-this.floorDepth*.11)+i*.13:null,
    windup:0,phase:0,flash:0,elapsed:0,knock:{x:0,y:0},
    ...(boss?{arrival:.72,boss:this.tower?createTowerBossState(this.floorDepth):warden?createWardenState():createBossState()}: {})});
   if(pack||wolf)Object.assign(this.enemies.at(-1),{patrol:pack,wolf:wolf&&i<3});
   tune(this.rift,this.enemies.at(-1));tuneRoute(this,this.enemies.at(-1),room);
  }
  if(boss&&this.region){
   const e=this.enemies.at(-1);e.boss.name=this.region.boss;e.campaignArt=[2,4,5,9,10,11][this.region.id];
  }
  if(pack||this.journey)return;
  if(normalPlan?.tier>=3)this.playSound('danger');
  this.createEffect('text',room.cx,room.cy-110,
   boss?(this.region?this.region.boss:this.tower?this.currentTowerStage().boss:warden?'DER RUNENWÄCHTER':'DER SCHLEIMKÖNIG'):
   this.dungeon.forest?room.roomLabel:eliteRoom?'ELITEKAMMER':'KAMMER VERSIEGELT','#f8c78f',1.05);
 }
 spawnReinforcements(room){
  const count=room.reinforcements||0;
  if(!count)return;
  room.reinforcements=0;
  const normalPlan=!this.tower?(room.normalPlan||
   normalEncounterPlan(room,this.clearCount,0)):null;
  const roster=this.tower?this.currentTowerStage().roster:null;
  const backline=this.tower?
   roster.filter(type=>['archer','scout','hexer','cultist'].includes(type)):[];
  const offsets=[[-165,115],[165,-115],[-175,-105],[175,105],[-180,0],[180,0]];
  let spawned=0;
  for(let i=0;i<count;i++){
   const type=!this.tower?pickNormalEnemy(normalPlan,i+4,this.random):
    i===0&&backline.length?backline[Math.floor(this.random()*backline.length)]:
    roster[Math.floor(this.random()*roster.length)];
   const spec=ENEMY_DATA[type],offset=offsets[i%offsets.length];
   const point=findSpawnPosition(this.dungeon,room,room.cx+offset[0],room.cy+offset[1],
    spec.radius,this.player,this.enemies.filter(e=>e.hp>0&&e.homeRoom===room.id));
   if(distance(point,this.player)<spec.radius+this.player.radius+72)continue;
   const hp=Math.round(spec.hp*(1+this.clearCount*(this.tower?.075:.10)+
    Math.max(0,this.floorDepth-1)*(this.tower?.115:.23))*challengeScale(this));
   this.enemies.push({x:point.x,y:point.y,homeRoom:room.id,type,radius:spec.radius,
    hp,maxHp:hp,speed:spec.speed*(1+this.clearCount*.025)*
     (this.tower?towerRoomSpeed(this.floorDepth):1+(normalPlan?.tier||0)*.022)*
     challengeScale(this),
    damage:spec.damage*(this.tower?towerRoomDamage(this.floorDepth):
     1+(normalPlan?.tier||0)*.055)*challengeScale(this),elite:false,eliteMod:null,
    eliteShot:2,spawnIndex:8+i,cooldown:.49+i*.13,specialCooldown:.75+i*.2,
    windup:0,phase:0,flash:0,elapsed:0,knock:{x:0,y:0}});
   tune(this.rift,this.enemies.at(-1));tuneRoute(this,this.enemies.at(-1),room);
   this.createEffect('ring',point.x,point.y,'#ffb486',.72,43);spawned++;
  }
  if(spawned)this.createEffect('text',room.cx,room.cy-119,'VERSTÄRKUNG!','#ffc29f',.95);
 }
 moveCompanion(c,target,desired,dt,speed=250){
  if(!this.dungeon||!target)return;
  c.moving=false;
  const dungeon=this.dungeon,d=distance(c,target);
  if(d<=desired+7)return;
  let seek=target;
  if(!hasLineOfSight(dungeon,c.x,c.y,target.x,target.y,false)){
   c.pathClock=(c.pathClock||0)-dt;
   const room=dungeon.roomAt(target.x,target.y)?.id;
   if(c.pathClock<=0||c.pathGoal!==room||!c.path?.length){
    c.path=findPath(dungeon,c,target,null,false);c.pathGoal=room;c.pathClock=.3;
   }
   const point=c.path?.find(point=>distance(c,point)>14);
   if(point)seek=point;
  }else{c.pathClock=0;c.path=[];}
  const n=normalized(seek.x-c.x,seek.y-c.y);
  const ox=c.x,oy=c.y,step=Math.min(Math.max(0,d-desired),speed*dt);
  this.move(c,n.x*step,n.y*step,c.radius);
  const travelled=Math.hypot(c.x-ox,c.y-oy);c.moving=travelled>.01;
  if(c.moving&&!c.companionAction)c.direction=normalized(c.x-ox,c.y-oy);
  c.stuckClock=Math.hypot(c.x-ox,c.y-oy)<.7&&d>200?(c.stuckClock||0)+dt:0;
  if(c.stuckClock>1.2&&distance(c,this.player)>240){
   const p=this.player;
   for(const [dx,dy] of [[-45,30],[45,30],[0,-55],[-70,-35],[70,-35],[0,0]]){
    if(!dungeon.canMove(p.x+dx,p.y+dy,c.radius,false))continue;
    c.x=p.x+dx;c.y=p.y+dy;c.path=[];c.pathClock=0;c.stuckClock=0;
    this.createEffect('burst',c.x,c.y,'#9fc8c2',.35,24);break;
   }
  }
 }
 updateServant(dt){
  const s=this.servant,p=this.player;if(!p)return;
  if(s){
   s.friendly=true;s.moving=false;s.cooldown=Math.max(0,s.cooldown-dt);
   s.healClock=Math.max(0,(s.healClock||0)-dt);
   const playerRoom=this.dungeon.roomAt(p.x,p.y),petRoom=this.dungeon.roomAt(s.x,s.y);
   if(playerRoom?.visited&&playerRoom?.id!==petRoom?.id&&distance(s,p)>180)this.regroupCompanion(s,playerRoom);
   const far=distance(s,p)>(s.kind==='bat'?300:185)||this.dungeon.roomAt(s.x,s.y)?.id!==playerRoom?.id;
   const near=this.enemies.filter(e=>e.hp>0&&distance(e,p)<520).sort((a,b)=>distance(a,s)-distance(b,s))[0];
   const fight=!!near&&!far,goal=fight?near:p,ideal=fight?(s.kind==='bat'?39:s.kind==='imp'?150:120):48;
   if(!s.companionAction)this.moveCompanion(s,goal,ideal,dt,s.kind==='bat'?300:255);
   const reach=s.kind==='bat'?100:s.kind==='imp'?390:420;
   if(!s.companionAction&&s.cooldown<=0&&fight&&distance(s,near)<reach&&hasLineOfSight(this.dungeon,s.x,s.y,near.x,near.y,false))beginCompanionAttack(s,near);
   advanceCompanion(s,dt,action=>this.resolveCompanionAttack(s,action));
  }
  const g=this.giant;if(!g)return;
  g.friendly=true;g.moving=false;g.life=Math.max(0,g.life-dt);g.cooldown=Math.max(0,g.cooldown-dt);
  if(g.life<=0){
   this.effects.push({type:'companion-vanish',kind:'giant',x:g.x,y:g.y,direction:g.direction,life:.48,maxLife:.48});
   this.giant=null;return;
  }
  const target=this.enemies.filter(e=>e.hp>0&&distance(e,p)<620).sort((a,b)=>distance(a,g)-distance(b,g))[0];
  if(target&&!g.companionAction)this.moveCompanion(g,target,65,dt,300);
  if(target&&!g.companionAction&&g.cooldown<=0&&distance(g,target)<122&&hasLineOfSight(this.dungeon,g.x,g.y,target.x,target.y,false))beginCompanionAttack(g,target);
  advanceCompanion(g,dt,action=>this.resolveCompanionAttack(g,action));
 }
 resolveCompanionAttack(s,action){
  const p=this.player,power=hasRunPower(p,'companionForce')?1.3:1,target=action.target;
  if(s.kind==='giant'){
   const point=action.targetPoint;
   if(!hasLineOfSight(this.dungeon,s.x,s.y,point.x,point.y,false))return;
   this.effects.push({type:'companion-impact',kind:'giant',x:point.x,y:point.y,life:.44,maxLife:.44});
   for(const e of [...this.enemies])if(e.hp>0&&distance(e,point)<72+e.radius)this.hitEnemy(e,(36+p.damage*.9)*power,normalized(e.x-s.x,e.y-s.y),{proc:false,companion:true});
   this.shake=Math.max(this.shake,3);return;
  }
  if(s.kind==='bat'){
   if(!target||target.hp<=0||distance(s,target)>=100||!hasLineOfSight(this.dungeon,s.x,s.y,target.x,target.y,false))return;
   this.hitEnemy(target,(14+p.damage*.55)*power,normalized(target.x-s.x,target.y-s.y),{proc:false,companion:true});
   this.effects.push({type:'companion-impact',kind:'bat',x:target.x,y:target.y-20,life:.24,maxLife:.24});
   if(s.healClock<=0&&!(p.statuses?.rot>0)){
    const heal=hasRunPower(p,'servantAegis')?6:3;p.hp=Math.min(p.maxHp,p.hp+heal);s.healClock=2.5;
    this.effects.push({type:'companion-heal',kind:'bat',x:s.x,y:s.y-24,toX:p.x,toY:p.y-24,life:.42,maxLife:.42});
    this.createEffect('text',p.x,p.y-43,'+'+heal,'#a4f4d9',.48);
   }return;
  }
  if(!target||target.hp<=0||!hasLineOfSight(this.dungeon,s.x,s.y,action.targetPoint.x,action.targetPoint.y,false))return;
  const shot=companionShot(s,action),imp=s.kind==='imp';
  this.spawnProjectile(shot.x,shot.y+27,shot.aim,(imp?11+p.damage*.36:24+p.damage*.62)*power,true,false,imp?560:430);
  const bullet=this.projectiles.at(-1);bullet.summonShot=s.kind;bullet.magicSplash=!imp;bullet.radius=imp?5:8;bullet.visualHeight=27;bullet.launchStart={x:s.x,y:s.y};
  this.effects.push({type:'companion-release',kind:s.kind,x:shot.x,y:shot.y,angle:shot.angle,life:.23,maxLife:.23});
 }
 collectGear(drop){
  const p=this.player;
  if(drop.picked)return true;
  if(this.journey?.recycle&&!drop.item.locked&&drop.item.origin==null&&itemValue(drop.item).shards<=this.journey.recycle){
   p.shards=(p.shards||0)+itemValue(drop.item).shards;this.logLoot(drop.item,'Zerlegt');
   drop.picked=true;this.saveStatistics();return true;
  }
  if(p.inventory.length>=18){
   if(this.progress.deposit){
    if(drop.retryAt>performance.now())return false;
    if(!this.progress.deposit(drop.item)){
     drop.retryAt=performance.now()+3000;
     this.createEffect('text',drop.x,drop.y,'Kein Platz · Beute liegt hier','#ffa699',2);
     return false;
    }
    this.logLoot(drop.item,'Lager');this.progress.itemsFound=(this.progress.itemsFound||0)+1;
    this.createEffect('text',drop.x,drop.y,'Ins Lager','#d3acff',1);
   }else if(this.forestId)return false;
   else this.runCoins+=12;
  }else{
   this.logLoot(drop.item,'Rucksack');
   p.inventory.push(drop.item);this.progress.itemsFound=(this.progress.itemsFound||0)+1;
   if(!p.equipment[drop.item.slot])equipItem(p,drop.item);
   if(this.forestId)this.saveStatistics();
   this.playSound('loot');
  }
  drop.picked=true;return true;
 }
 update(dt,camera=this.camera){
  if(this.mode!=='playing')return;
  dt=Math.min(.034,Math.max(0,dt));
  this.shake=Math.max(0,this.shake-dt*19);
  if(this.hitstop>0){this.hitstop=Math.max(0,this.hitstop-dt);if(this.enemies.some(e=>e.hp>0))return}
  this.time+=dt;
  if(this.exitPortal){
   this.exitPortal.arming=Math.max(0,this.exitPortal.arming-dt);
   // Re-enter the portal deliberately; standing next to a fallen boss is not enough.
   if(distance(this.player,this.exitPortal)>82)this.exitPortal.ready=true;
   if(this.exitPortal.arming===0&&this.exitPortal.ready&&distance(this.player,this.exitPortal)<36){
    // A portal triggers at 36 px, before the 30 px pickup radius.
    // Secure the one promised chapter item, even if the boss died in another room.
    for(const prize of [this.journey?.trophy,this.journey?.prize]){
    const drop=prize&&this.loot.find(v=>v.item===prize&&!v.picked);
    if(drop&&!this.collectGear(drop)&&!this.exitPortal.warned){
     this.exitPortal.warned=true;this.exitPortal.ready=false;
     this.createEffect('text',this.player.x,this.player.y-105,'Lager voll · Platz schaffen oder erneut ohne Beute eintreten','#ffb381',5);
     return;
    }
    }
    this.exitPortal=null;this.finish(true);return;
   }
  }
  this.progress.statistics.playTime+=dt;
  this.updateServant(dt);
  this.updatePuddles(dt);
  this.tickPlayerStatuses(dt);
  if(this.mode!=='playing')return;
  this.ambientClock-=dt;
  if(this.ambientClock<=0){
   const biome=this.dungeon.roomAt(this.player.x,this.player.y)?.biome;
   this.playSound(biome==='flooded'?'drip':biome==='fungal'?'cavern':'wind');
   this.ambientClock=10+this.random()*7;
  }
  this.statisticsSaveClock+=dt;
  if(this.statisticsSaveClock>=8){this.statisticsSaveClock=0;this.saveStatistics()}
  const p=this.player,move=this.input.movement(),aim=this.input.aiming(p,camera);
  if(Number.isFinite(aim.x)&&Number.isFinite(aim.y))p.direction=aim;
  // The right-hand attack stick owns facing while the left stick still moves.
  p.touchAiming=Boolean((this.input.mobileAttack&&this.input.attackAim)||
   (this.input.attackTapQueued&&this.input.attackTapAim));
  if(p.kind==='summoner')p.summonerAimActive=Boolean(this.input.mouse?.active);
  const moveFromX=p.x,moveFromY=p.y;
  let locomotionDash=p.dashTimer>0;
  p.attackTimer=Math.max(0,(p.attackTimer||0)-dt);
  p.castTimer=Math.max(0,(p.castTimer||0)-dt);
  p.hurtTimer=Math.max(0,(p.hurtTimer||0)-dt);
  p.comboTime=Math.max(0,(p.comboTime||0)-dt);
  p.dashCooldown=Math.max(0,p.dashCooldown-dt);
  p.abilityCooldown=Math.max(0,p.abilityCooldown-dt);
  tickSkills(this,dt);
  p.attackCooldown=Math.max(0,p.attackCooldown-dt);
  p.invulnerable=Math.max(0,p.invulnerable-dt);
  p.bladeGuard=Math.max(0,(p.bladeGuard||0)-dt);
  p.counterReady=Math.max(0,(p.counterReady||0)-dt);
  p.evadeEmpower=Math.max(0,(p.evadeEmpower||0)-dt);
  if(this.input.consumeDash(p.dashCooldown<=0,dt)&&p.dashCooldown<=0){
   const interrupted=p.knightAction||p.heroAction;
   // Dash can cancel the wind-up. Released effects keep their cooldown.
   if(interrupted&&!interrupted.fired&&interrupted.clip!=='dash'){
    if(interrupted.clip==='special'){p.abilityCooldown=0;p.castTimer=0}
    else if(p.kind==='warrior')p.comboStep=Math.max(0,p.comboStep-1);
    p.attackCooldown=0;p.attackTimer=0;
   }
   p.dodgeConfirmed=false;
   p.dashVector=Math.hypot(move.x,move.y)>.1?normalized(move.x,move.y):{...p.direction};
   if(p.kind==='warrior')beginKnightAction(p,'dash',.18,p.dashVector);
   else beginHeroAction(p,'dash',.18,p.dashVector);
   locomotionDash=true;
   p.dashTimer=.18;p.dashCooldown=(p.specialization==='ranger'?.75:1.05)*(hasSet(p,'tempest')?.84:1);p.invulnerable=Math.max(p.invulnerable,.26);
   this.createEffect('burst',p.x,p.y,CLASSES[p.kind].color,.25,20);
   onDash(this);onBuildDash(this);dashPower(p);this.playSound('dash');
  }
  if(p.dashTimer>0){
   this.move(p,p.dashVector.x*690*dt,p.dashVector.y*690*dt);
   breakNearby(this,p,18);
   p.dashTimer=Math.max(0,p.dashTimer-dt);
   if(this.random()<.65)this.createEffect('spark',p.x,p.y,'#c1e9e4',.28,7);
  }else if(!(p.statuses?.stun>0)&&!knightStrikePlanted(p)){
   // The authored melee poses plant both boots for their short contact cycle.
   this.move(p,move.x*p.speed*dt*(p.statuses?.slow>0?.60:1),
    move.y*p.speed*dt*(p.statuses?.slow>0?.60:1));
  }
  advanceLocomotion(p,moveFromX,moveFromY,locomotionDash,dt);
  if(p.kind==='warrior')this.updateKnightAction(dt);else this.updateHeroAction(dt);
  const canCast=p.abilityCooldown<=0&&p.dashTimer<=0;
  const special=this.input.consumeAbility(canCast,dt)&&canCast;
  if(special)this.ability();
  const ready=p.attackCooldown<=0&&!p.heroAction&&!p.knightAction&&p.hurtTimer<=.20;
  const attacking=this.input.attacking(p.kind,ready,dt);
  if(p.kind==='hunter'){
   p.hunterCharge=attacking?(p.hunterCharge||0)+dt:0;
   if(attacking&&p.attackCooldown<=0&&!p.heroAction&&p.hurtTimer<=.20){
    const charged=p.hunterCharge>=.9;
    this.attack(charged);
    if(charged)p.hunterCharge=0;
   }
  }else if(p.kind==='alchemist'){
   // Hold for a live target preview, release to throw exactly once.
   const released=this.input.consumeLobRelease?.()||false;
   if(attacking){
    this.alchemyAiming=true;
    this.alchemyTarget=this.input.lobTarget?.(p,camera,260,this.enemies)||
     this.input.target?.(p,camera,260)||{x:p.x+aim.x*235,y:p.y+aim.y*235};
   }else if(released){
    this.alchemyAiming=false;
    const selected=this.input.lobTarget?.(p,camera,260,this.enemies)||this.alchemyTarget;
    if(selected)this.queuedAlchemyThrow=selected;
    this.input.clearLobAim?.();
   }else if(this.alchemyAiming){
    // Pointer cancellation, window blur and lost focus must not cause a throw.
    this.alchemyAiming=false;this.alchemyTarget=null;
    this.input.clearLobAim?.();
   }
   p.flaskTarget=this.alchemyAiming?this.alchemyTarget:null;
   p.flaskMouseAim=Boolean(this.input.mouse?.active);
   if(!attacking&&this.queuedAlchemyThrow&&p.attackCooldown<=0&&!p.heroAction&&p.hurtTimer<=.20){
    this.alchemyThrowTarget=this.queuedAlchemyThrow;
    this.queuedAlchemyThrow=null;this.attack();this.alchemyThrowTarget=null;
   }
  }else if(attacking&&p.attackCooldown<=0&&!(p.hurtTimer>.20))this.attack();

  if(p.kind==="summoner")advanceSpiritTurn(p,dt);
  if(p.summonElapsed<SUMMON_DURATION){
   const previous=p.summonElapsed;
   const interrupted=p.moving||p.heroAction||p.hurtTimer>0||attacking;
   p.summonElapsed=interrupted?SUMMON_DURATION:Math.min(SUMMON_DURATION,previous+dt);
   if(!interrupted&&previous<SUMMON_DURATION/2&&p.summonElapsed>=SUMMON_DURATION/2&&this.servant){
    this.linkSummon(summonerShot(p),this.servant);
   }
  }
  if(this.dungeon.forest)wilderness(this,dt);
  this.entrance(this.dungeon.roomAt(p.x,p.y));
  this.updateEnemies(dt);
  if(this.mode!=='playing')return;
  this.updateProjectiles(dt);
  towerRoomHazard(this,dt);
  if(this.journey)hazards(this,dt);
  this.updateHazards(dt);
  if(this.mode!=='playing')return;
  for(const drop of this.loot)if(!drop.picked&&distance(drop,p)<30){
   if(drop.type==='gear'){
    if(!this.collectGear(drop))continue;
   }else{
    drop.picked=true;
    if(drop.type==='coin')this.runCoins+=drop.value;
    else if(drop.type==='heal'&&!(p.statuses?.rot>0))p.hp=Math.min(p.maxHp,p.hp+drop.value);
   }
   this.createEffect('text',drop.x,drop.y,drop.type==='gear'?drop.item.name:
    drop.type==='coin'?'+'+drop.value+' Gold':'+'+drop.value+' LP',
    drop.type==='coin'?'#ffe29d':drop.type==='gear'?'#d3acff':'#b6efba',.7);
  }
  this.loot=this.loot.filter(d=>!d.picked);
  for(const e of this.effects)e.life-=dt;
  this.effects=this.effects.filter(e=>e.life>0);
  // Progress is earned only after a sealed encounter is actually defeated.
  const room=this.dungeon.roomAt(p.x,p.y);
  const titan=this.dungeon.forest&&this.dungeon.rooms[17];
  const killed=titan?.type==='boss'&&titan.visited&&!titan.cleared&&titan.pack[0].hp<=0;
  const pending=killed?titan:this.dungeon.forest?(room?.visited&&!room.cleared&&room.type!=='start'?room:null):this.dungeon.rooms.find(r=>r.visited&&!r.cleared&&r.type!=='start'&&r.type!=='treasure');
  if(pending&&pending.reinforcements>0){
   // If the first wave disappears in a few swings, announce new enemies
   // promptly instead of opening the door before the delayed wave arrives.
   const alive=this.enemies.some(e=>e.hp>0&&e.homeRoom===pending.id);
   pending.waveTimer=Math.max(0,(pending.waveTimer||0)-dt);
   if(!alive)pending.waveTimer=Math.min(pending.waveTimer,.72);
   if(!pending.waveWarned&&pending.waveTimer<=.85){
    pending.waveWarned=true;
    this.createEffect('ring',pending.cx,pending.cy,'#ffb486',.82,75);
    this.createEffect('text',pending.cx,pending.cy-91,'VERSTÄRKUNG NAHT','#ffce99',.76);
    this.playSound('danger');
   }
   if(pending.waveTimer<=0)this.spawnReinforcements(pending);
  }
  if(pending&&!pending.reinforcements&&!this.enemies.some(e=>e.hp>0&&e.homeRoom===pending.id)){
   if(this.journey&&taskPending(this,pending,dt))return;
   if(advance(this,pending))return;
   pending.cleared=true;this.clearCount++;
   if(this.rift){
    if(pending.type==='boss'){
     this.bossDefeated=true;this.hazards=this.hazards.filter(h=>!h.regional);
    }
    if(pending.hoard)this.dropGear(pending.cx,pending.cy,true,true);
    this.saveStatistics();
    if(!this.rift.done){
     this.createEffect('text',pending.cx,pending.cy-100,'Fortschritt '+this.rift.count+' / '+this.rift.need,'#ffdd9b',2);
     if(this.clearCount%2===0)this.offerUpgrades();
    }
    this.notify();return;
   }
   if(this.journey&&pending.type==='elite'&&this.dungeon.rooms.some(r=>r.type==='trap'&&r.cleared))this.journey.snowPatrol=true;
   if(this.journey){clearChapterRoom(this,pending);return}
   if(pending.type==='boss'){
    this.bossDefeated=true;
    if(this.region)this.hazards=this.hazards.filter(h=>!h.regional);
    if(this.forestId){
     this.saveStatistics();
     this.createEffect('text',pending.cx,pending.cy-134,this.region.npc+' gerettet','#ffd486',3);
    }
    this.exitPortal={x:pending.cx,y:pending.cy,arming:1.1,ready:false};
    this.createEffect('ring',pending.cx,pending.cy,'#b7a9ff',1.4,85);
    this.createEffect('text',pending.cx,pending.cy-94,'PORTAL ERSCHIENEN','#d5c3ff',2.2);
    this.playSound('portal');this.notify();return;
   }
   this.createEffect('text',pending.cx,pending.cy-110,'KAMMER GESÄUBERT','#a9f1b4',1.4);
   if(this.forestId){
    this.saveStatistics();
    if(pending.quest&&!this.bossDefeated){
     this.questDone=true;this.createEffect('text',pending.cx,pending.cy-178,pending.quest+' gefunden','#ffdb84',2);
    }
    this.createEffect('text',pending.cx,pending.cy-145,'+3 Holz · +2 Stein · +1 Eisen','#ffda91',2);
   }
   if(pending.type==='elite')this.dropGear(pending.cx,pending.cy,true);
   else if(this.random()<.28)this.dropGear(pending.cx,pending.cy);
   if(this.clearCount%2===0)this.offerUpgrades();else this.notify();
  }
  // A defeated boss leaves the floor explorable until the portal is entered.
 }
 attack(charged=false){
  const p=this.player;const kind=p.kind;
  if(HERO_KINDS.includes(kind))return this.beginHeroAttack(charged);
  if(kind==='warrior'&&(p.knightAction||p.hp<=0))return false;
  p.attackCooldown=p.attackDelay*(charged?1.22:1);p.attackTimer=charged?.3:.18;
  this.attackSequence++;
  if(kind==='warrior'){
   const blade=p.equipment?.weapon?.baseId;
   if(blade==='greatsword')p.attackCooldown*=1.25;
   else if(blade==='duelist')p.attackCooldown*=.82;
   else if(blade==='axe')p.attackCooldown*=1.10;
   p.comboStep=p.comboTime>0?(p.comboStep%3)+1:1;
   p.comboTime=.85;
   if(p.comboStep===3)p.attackCooldown*=1.26;
   p.attackTimer=p.attackCooldown;
   const action=beginKnightAction(p,'attack'+p.comboStep,p.attackCooldown);
   action.comboStep=p.comboStep;action.blade=blade;
  }
 }
 beginHeroAttack(charged=false){
  const p=this.player;
  if(p.heroAction||p.hp<=0)return false;
  p.attackCooldown=p.attackDelay*(charged?1.22:1);p.attackTimer=p.attackCooldown;
  this.attackSequence++;
  const action=beginHeroAction(p,'attack',Math.min(.52,p.attackCooldown));
  action.charged=charged;action.sequence=this.attackSequence;
  if(this.input.mouse?.active&&p.kind!=='alchemist')action.target={...this.input.target(p,this.camera,10000)};
  // Touch/keyboard casts converge on the first enemy intersecting the aimed
  // floor ray. A raised staff tip otherwise shoots over point-blank targets.
  if(!this.input.mouse?.active&&['mage','summoner','glasscannon'].includes(p.kind)){
   const maxAimDistance=p.kind==='glasscannon'?CLASSES.glasscannon.range:260;
   const d=normalized(action.direction.x,action.direction.y);
   const candidates=this.enemies.filter(e=>e.hp>0).map(e=>{
    const dx=e.x-p.x,dy=e.y-p.y;
    return {e,along:dx*d.x+dy*d.y,across:Math.abs(dx*d.y-dy*d.x)};
   }).filter(({e,along,across})=>along>0&&along<=maxAimDistance&&across<=e.radius&&hasLineOfSight(this.dungeon,p.x,p.y,e.x,e.y))
    .sort((a,b)=>a.along-b.along);
   if(candidates.length){const e=candidates[0].e;action.target={x:e.x,y:e.y-HERO_PROJECTILE_HEIGHT};}
  }
  if(p.kind==='alchemist'){
   const target=this.alchemyThrowTarget||this.input.target?.(p,this.camera,260)||
    {x:p.x+p.direction.x*260,y:p.y+p.direction.y*260};
   lockFlaskTarget(p,action,target,flaskRecipe(action.sequence-1));
   p.flaskRecipe=flaskRecipe(this.attackSequence);
  }
  return true;
 }
 updateHeroAction(dt){
  const p=this.player;if(p.hp<=0){p.heroAction=null;return;}
  advanceHeroAction(p,dt,action=>{
   if(action.clip==='special')this.resolveHeroSpecial(action);else this.resolveHeroAttack(action);
  });
 }
 resolveHeroAttack(action){
  const p=this.player,kind=p.kind,shot=heroShot(p,action),aim=shot.aim,charged=action.charged;
  this.playSound(kind);this.heroReleaseEffect(action);
   const shotDamage=kind==='hunter'&&charged?p.damage*2.05:p.damage;
    // The rogue uses paired daggers whenever a target is within striking distance.
    if(kind==='hunter'&&p.specialization==='ranger'){
     const close=this.enemies.filter(e=>e.hp>0&&distance(e,p)<94+e.radius&&
       normalized(e.x-p.x,e.y-p.y).x*aim.x+normalized(e.x-p.x,e.y-p.y).y*aim.y>.25);
     if(close.length){
      this.createEffect('slash',p.x,p.y,'#a9e8b8',.26,92,Math.atan2(aim.y,aim.x));
      for(const e of close)this.hitEnemy(e,p.damage*1.45,aim,{melee:true});
      return;
     }
    }
   if(kind==='glasscannon'){
    this.spawnHeroProjectile(shot,aim,p.damage,false,false,1030);
    const bullet=this.projectiles.at(-1);bullet.rifle=true;bullet.radius=4;
    this.createEffect('spark',shot.x,shot.y,'#efd0ff',.16,20);
    return;
   }
   if(kind==='alchemist'){
    this.throwFlask(action.recipe,p.damage*.93,false,action.target,aim,shot);
    return;
   }
   const shotSpeed=kind==='hunter'&&charged ? 840 :
    kind==='mage'&&this.standardDungeon ? 610 : null;
   this.spawnHeroProjectile(shot,aim,
    kind==='summoner'?p.damage*.32:shotDamage,
    ['mage','glasscannon','summoner'].includes(kind),false,shotSpeed);
   this.projectiles[this.projectiles.length-1].magicSplash=kind==='mage';
   if(kind==='summoner')Object.assign(this.projectiles.at(-1),{spellColor:shot.color||'#a4dfbf',brands:true});
   if(kind==='mage')this.projectiles.at(-1).spellColor=p.specialization==='pyromancer'?'#ffb866':p.specialization==='cryomancer'?'#a4efff':'#75e8f0';
   if(kind==='hunter'&&p.specialization==='marksman'){
     const bolt=this.projectiles[this.projectiles.length-1];
     bolt.pierce=2;bolt.hitIds=new Set();bolt.charged=true;
     this.createEffect('spark',shot.x,shot.y,'#ffcf93',.18,23);
    }
    if(kind==='hunter'&&charged){
    const arrow=this.projectiles[this.projectiles.length-1];
    arrow.pierce=hasRunPower(p,'trueshot')?4:3;arrow.hitIds=new Set();arrow.charged=true;
    this.createEffect('slash',p.x+aim.x*24,p.y+aim.y*24,'#d4f7a6',.28,70,Math.atan2(aim.y,aim.x));
   }
   if(kind==='hunter'&&!charged&&hasRunPower(p,'multishot')){
    p.volleyCount=(p.volleyCount||0)+1;
    if(p.volleyCount%4===0){
     for(const spread of [-.12,.12]){
      const a=Math.atan2(aim.y,aim.x)+spread;
      this.spawnHeroProjectile(shot,{x:Math.cos(a),y:Math.sin(a)},p.damage*.62,false,false);
     }
     this.createEffect('ring',p.x,p.y,'#bceea7',.20,27);
    }
   }
   if(hasAffix(p,'triple'))for(const delta of [-.15,.15]){
    const a=Math.atan2(aim.y,aim.x)+delta;
    this.spawnHeroProjectile(shot,{x:Math.cos(a),y:Math.sin(a)},p.damage*.55,kind==='mage',false);
   }
   this.createEffect('spark',shot.x,shot.y,CLASSES[kind].color,charged?.3:.19,charged?25:13);
 }
 spawnHeroProjectile(shot,direction,damage,magic=false,hostile=false,speed=null){
  // Collision stays on the dungeon floor, while the visible projectile flies
  // at hand height. A horizontal phone shot still hits an enemy on that row.
  const height=HERO_PROJECTILE_HEIGHT;
  this.spawnProjectile(shot.x,shot.y+height,direction,damage,magic,hostile,speed);
  const bullet=this.projectiles.at(-1);bullet.visualHeight=height;
  bullet.launchStart={x:shot.mount.x,y:shot.mount.y+height};
 }
 linkSummon(shot,ally){
  this.effects.push({type:'grimoire-link',color:shot.color,x:shot.x,y:shot.y,toX:ally.x,toY:ally.y-12,life:.30,maxLife:.30});
 }
 heroReleaseEffect(action){
  const p=this.player,shot=heroShot(p,action);
  if(action.clip==='special'&&['glasscannon','summoner'].includes(p.kind))return;
  this.effects.push({type:'hero-release',kind:p.kind,x:shot.x,y:shot.y,
   angle:shot.angle,life:.18,maxLife:.18});
 }
 updateKnightAction(dt){
  const p=this.player;
  if(p.hp<=0){p.knightAction=null;return;}
  advanceKnightAction(p,dt,action=>{
   if(action.clip==='special')this.resolveKnightSpecial(action);
   else this.resolveKnightStrike(action);
  });
 }
 resolveKnightStrike(action){
  const p=this.player,aim=action.direction,blade=action.blade;
  this.playSound(action.comboStep===3?'finisher':'slash');
   const finisher=action.comboStep===3,reach=p.reach+(finisher?13:0)+(blade==='greatsword'?20:0);
   breakNearby(this,p,reach,o=>{const v=normalized(o.x-p.x,o.y-p.y);return v.x*aim.x+v.y*aim.y>(blade==="axe"?.19:blade==="duelist"?.68:.45)&&hasLineOfSight(this.dungeon,p.x,p.y,o.x,o.y)});
   const angle=Math.atan2(aim.y,aim.x);
    const query=typeof window!=='undefined'?new URLSearchParams(window.location.search):null;
    const fullPreview=query?.has('previewKnight053');
    const northPreview=fullPreview||query?.has('previewKnightUp');
    const tip=paladinImpact(p,action)||knightProductionImpact(p,aim,action.clip,query)||
     knightSide053Impact(p,aim,action.clip,fullPreview)||
     knightNorth051Impact(p,aim,action.clip,northPreview,fullPreview)||
     knightBladeTip(p,aim,action.clip);
   this.effects.push({type:'knight-slash',x:tip.x,y:tip.y,angle,
    radius:Math.min(26,reach*.35),step:action.comboStep,life:.18,maxLife:.18});
   if(finisher){
    this.createEffect('ring',p.x+aim.x*45,p.y+aim.y*45,'#ffe29d',.35,45);
    this.shake=Math.max(this.shake,4);
   }
   for(const e of this.enemies){
    const delta=normalized(e.x-p.x,e.y-p.y);
    if(e.hp>0&&hasLineOfSight(this.dungeon,p.x,p.y,e.x,e.y)&&distance(e,p)<reach+e.radius&&delta.x*aim.x+delta.y*aim.y>(blade==='axe'?.19:blade==='duelist'?.68:.45))
     this.hitEnemy(e,p.damage*(finisher?1.55:action.comboStep===2?1.14:1)*(blade==='duelist'?.88:blade==='greatsword'?1.12:1),aim,{finisher,melee:true});
   }
   if(finisher&&(hasRunPower(p,'shockwave')||p.masteries?.includes('juggernaut'))){
    const radius=hasRunPower(p,'shockwave')?145:110;
    const bonus=hasRunPower(p,'shockwave')?.45:.30;
    for(const e of [...this.enemies]){
     const delta=normalized(e.x-p.x,e.y-p.y);
     if(e.hp>0&&hasLineOfSight(this.dungeon,p.x,p.y,e.x,e.y)&&distance(e,p)<radius+e.radius&&delta.x*aim.x+delta.y*aim.y>.2)
      this.hitEnemy(e,p.damage*bonus,aim,{proc:false});
    }
    this.createEffect('ring',p.x+aim.x*45,p.y+aim.y*45,'#ffd58d',.30,radius);
   }
 }
 resolveKnightSpecial(action){
  const p=this.player;
  this.playSound('ability');
  this.effects.push({type:'knight-whirl',x:p.x,y:p.y,radius:144,life:.32,maxLife:.32});
  this.shake=Math.max(this.shake,5);
  for(const e of [...this.enemies])if(e.hp>0&&distance(e,p)<145+e.radius&&hasLineOfSight(this.dungeon,p.x,p.y,e.x,e.y))
   this.hitEnemy(e,p.damage*1.9,normalized(e.x-p.x,e.y-p.y),{melee:true,finisher:true});
 }
 ability(){
  const p=this.player;
  if(p.dashTimer>0||p.hp<=0)return false;
  if(HERO_KINDS.includes(p.kind))return this.beginHeroSpecial();
  p.abilityCooldown=7;beginKnightAction(p,'special',.64);p.castTimer=.64;p.attackTimer=0;
  p.attackCooldown=Math.max(p.attackCooldown,.64);
 }
 beginHeroSpecial(){
  const p=this.player;
  p.abilityCooldown=p.kind==='summoner'?14:p.kind==='alchemist'?10.5:p.specialization==='cryomancer'?6.5:7;
  const duration=p.kind==='summoner'?.66:p.kind==='mage'?.54:.48;
  const action=beginHeroAction(p,'special',duration);
  if(p.kind==='hunter'&&this.input.mouse?.active)action.target={...this.input.target(p,this.camera,10000)};
  p.castTimer=duration;p.attackTimer=0;
  p.attackCooldown=Math.max(p.attackCooldown,duration);
  if(p.kind==='alchemist'){
   const target=this.input.target?.(p,this.camera,315)||{x:p.x+p.direction.x*315,y:p.y+p.direction.y*315};
   lockFlaskTarget(p,action,target,flaskRecipe(this.attackSequence));
  }
  return true;
 }
 resolveHeroSpecial(action){
  const p=this.player,shot=heroShot(p,action),aim=p.kind==='hunter'?shot.aim:action.direction;this.playSound('ability');this.heroReleaseEffect(action);
  if(p.kind==='mage'&&p.masteries?.includes('warding')){
   p.shield=Math.max(p.shield||0,13);this.createEffect('ring',p.x,p.y,'#a9c7ff',.45,40);
  }
  if(p.kind==='glasscannon'){
   const center={x:p.x+aim.x*130,y:p.y+aim.y*130};
   this.createEffect('ring',center.x,center.y,'#eec1ff',.65,150);
   for(const e of [...this.enemies])if(e.hp>0&&distance(e,center)<150+e.radius)
    this.hitEnemy(e,p.damage*2.1,aim,{magic:true});
   p.shield=Math.max(p.shield||0,5);
  }else if(p.kind==='summoner'){
   // A short-lived siege giant complements the permanent summon.
   const center={x:p.x+aim.x*56,y:p.y+aim.y*56};
   const valid=this.dungeon.canMove(center.x,center.y,25,false);
   const x=valid?center.x:p.x,y=valid?center.y:p.y;
   this.giant={x,y,kind:'giant',radius:25,friendly:true,life:3.8,maxLife:3.8,cooldown:0,direction:{...aim},appearanceElapsed:0,visualTime:0};
   if(summonerEnabled())this.linkSummon(shot,this.giant);
   if(hasRunPower(p,'servantAegis'))p.shield=Math.min(45,Math.max(0,p.shield||0)+12);
   this.createEffect('ring',x,y,'#e7c3a0',.75,85);
   this.createEffect('text',x,y-70,'RIESENRUF','#f4d4a4',.9);
  }else if(p.kind==='alchemist'){
   this.throwFlask(action.recipe,p.damage*1.30,true,action.target,aim,shot);
  }else if(p.kind==='hunter'){
   for(let i=-3;i<=3;i++){
    const angle=Math.atan2(aim.y,aim.x)+i*.14;
    this.spawnHeroProjectile(shot,{x:Math.cos(angle),y:Math.sin(angle)},p.damage*.94,false,false);
   }
  }else{
   const center={x:p.x+aim.x*165,y:p.y+aim.y*165};
   const spellColor=p.specialization==='pyromancer'?'#ff9259':p.specialization==='cryomancer'?'#90e6f5':'#d5a7ff';
    this.createEffect('ring',center.x,center.y,spellColor,.65,133);
   this.createEffect('ember',center.x-27,center.y-13,'#e7abff',.38,24);
   this.createEffect('ember',center.x+39,center.y+17,'#f1ad77',.45,21);
   for(const e of [...this.enemies])if(e.hp>0&&distance(e,center)<133+e.radius)
    {
     this.hitEnemy(e,p.damage*(p.specialization==='pyromancer'?2.45:p.specialization==='cryomancer'?2.20:2.8),aim,{magic:true});
     if(p.specialization==='pyromancer')e.burn=Math.max(e.burn||0,4.6);
     if(p.specialization==='cryomancer')e.slow=Math.max(e.slow||0,3.3);
    }
   if(hasRunPower(p,'arcaneBloom')){
    this.createEffect('ring',center.x,center.y,'#f1a9f6',.72,175);
    for(const e of [...this.enemies])if(e.hp>0&&distance(e,center)>115&&distance(e,center)<190+e.radius)
     this.hitEnemy(e,p.damage*.95,aim,{proc:false});
   }
  }
 }
 throwFlask(recipe,damage,large=false,targetOverride=null,aimOverride=null,socketOverride=null){
  const p=this.player,aim=aimOverride||p.direction,maxRange=large?315:260;
  const target=targetOverride||(!large&&this.alchemyThrowTarget)||this.input.target?.(p,this.camera,maxRange)||
   {x:p.x+aim.x*maxRange,y:p.y+aim.y*maxRange};
  const {x,y,range}=flaskLanding(p,target,aim,large,this.dungeon);
  const flight=(this.standardDungeon ? .34 : .52)+range/1200,socket=socketOverride||heroShot(p,{direction:aim}),startX=socket.x,startY=socket.y+9;
  this.projectiles.push({x:startX,y:startY,vx:0,vy:0,
   damage,magic:false,hostile:false,life:flight+.2,radius:9,
   alchemy:recipe,weaponId:p.equipment?.weapon?.baseId,flask:true,startX,startY,targetX:x,targetY:y,
   flight,flightTotal:flight,arcHeight:0,large});
  this.createEffect('spark',socket.x,socket.y,'#f6e2b8',.18,12);
 }
 detonateFlask(b){
  if(this.player.build&&this.player.kind==="alchemist")this.player.charge=Math.min(this.player.chargeMax,this.player.charge+3);
  if(b.exploded)return;
  b.exploded=true;b.life=0;
  const colors={burn:'#ff985a',poison:'#9fe786',frost:'#91d9f5'};
  const color=colors[b.alchemy]||'#d4e5aa';
  const radius=flaskRadius(this.player,b.large);
  const p=this.player;
  if(p.kind==='alchemist'&&this.enemies.some(e=>e.hp>0&&!isBossInvulnerable(e)&&distance(e,b)<radius+e.radius)){
   p.reagents=(p.reagents||0)|({burn:1,poison:2,frost:4}[b.alchemy]||0);
   if(p.reagents===7){
    p.reagents=0;
    const heal=p.statuses?.rot>0?0:Math.min(5,p.maxHp-p.hp);
    if(heal>0){
     p.hp+=heal;this.createEffect('text',p.x,p.y-48,'+'+Math.round(heal)+' LP','#b4f4aa',.65);
    }
   }
  }
  this.createEffect('ring',b.x,b.y,color,.52,radius);
  this.createEffect('burst',b.x,b.y,color,.48,b.large?57:32);
  this.shake=Math.max(this.shake,b.large?4:2);
  this.puddles.push({x:b.x,y:b.y,kind:b.alchemy,radius,
   life:b.large?4.3:3.3,maxLife:b.large?4.3:3.3,
   damage:b.damage*(b.large?.75:.48),tick:0,large:b.large});
  for(const enemy of [...this.enemies])if(enemy.hp>0&&distance(enemy,b)<radius+enemy.radius){
   this.hitEnemy(enemy,b.damage*(b.large?1.22:1),normalized(enemy.x-b.x,enemy.y-b.y),{magic:true});
   if(enemy.hp>0)this.applyAlchemyStatus(enemy,b.alchemy,b.large);
  }
 }
 applyAlchemyStatus(enemy,kind,large=false){
  const duration=hasRunPower(this.player,'longBrew')?1.5:1;
  if(kind==='burn')enemy.burn=Math.max(enemy.burn||0,(large?5:3.5)*duration);
  else if(kind==='poison')enemy.poison=Math.max(enemy.poison||0,(large?5.5:4)*duration);
  else if(kind==='frost')enemy.slow=Math.max(enemy.slow||0,(large?4.5:3.1)*duration);
 }
 updatePuddles(dt){
  for(const puddle of this.puddles){
   puddle.life-=dt;puddle.tick-=dt;
   if(puddle.tick>0||puddle.life<=0)continue;
   puddle.tick=.45;
   for(const enemy of [...this.enemies])if(enemy.hp>0&&distance(enemy,puddle)<puddle.radius+enemy.radius){
    this.hitEnemy(enemy,puddle.damage*.36,normalized(enemy.x-puddle.x,enemy.y-puddle.y),{proc:false,magic:true});
    if(enemy.hp>0)this.applyAlchemyStatus(enemy,puddle.kind,puddle.large);
   }
  }
  this.puddles=this.puddles.filter(p=>p.life>0);
 }
 spawnProjectile(x,y,dir,damage,magic=false,hostile=false,speedOverride=null){
  const speed=speedOverride??(hostile?250:magic?490:690);
  this.projectiles.push({x,y,vx:dir.x*speed,vy:dir.y*speed,damage,magic,hostile,
   life:hostile?3.1:1.2,radius:magic?9:hostile?9:5});
 }
 hitEnemy(e,damage,dir,options={}){
  if(!e||e.hp<=0||isBossInvulnerable(e))return;
  const p=this.player,proc=options.proc!==false;
  const critical=proc&&this.random()<Math.min(1,p.crit+(p.evadeEmpower>0?.17:0));
  let d=proc?beforeHit(this,e,damage):damage;
  if(options.companion&&e.sigilTime>0)d*=this.standardDungeon&&this.servant?.kind==="bat" ? 1.18 : 1.28;
  if(proc){
   d=towerRelicDamage(this,e,d);d=towerEnemyDamage(e,d,dir);d=encounterMitigation(e,d,dir);
   d*=buildDamageFactor(p,options)*hitPower(p,e);
  }
  if(this.standardDungeon){
   if(p.kind==='alchemist'&&e.type==='boss'&&options.magic){
    const reactions=Number(e.burn>0)+Number(e.poison>0)+Number(e.slow>0);
    d*=1+.14*reactions;
   }
   if(p.kind==='mage'&&options.magic&&e.type==='boss'&&e.boss?.exposed>0)d*=1.25;
   if(p.kind==='hunter'&&e.type!=='boss')d*=options.charged ? 1.22 : 1.10;
  }
  if(proc&&p.practice&&!options.companion)d=weaponHit(p,d);
  if(critical)d*=1.7;
  // A short, visible post-attack opening rewards learning the boss pattern.
  if(e.type==='boss'&&e.boss?.exposed>0)d*=1.18;
  if(proc){
   if(options.melee&&p.counterReady>0)p.counterReady=0;
   p.hitCount++;
   if(p.hitCount%4===0&&p.upgradeIds.includes('bolt'))d+=p.damage*.7;
   if(p.evadeEmpower>0)p.evadeEmpower=0;
  }
  d=Math.max(1,Math.round(d));
  if(e.type==='boss')d=cappedBossDamage(e,d);
  const hpBefore=e.hp;
  const threshold=Math.ceil(e.maxHp*PHASE_TWO_AT);
  if(e.type==='boss'&&['tower','sovereign'].includes(e.boss?.variant)){
   applyTowerBossDamage(this,e,d);
  }else if(e.type==='boss'&&e.boss.phase===1&&e.hp-d<=threshold){
   e.hp=threshold;startPhaseTwo(this,e);
  }else e.hp=Math.max(0,e.hp-d);
  recordDamage(this.progress.statistics,this.runStatistics,Math.max(0,hpBefore-e.hp),'dealt');
  e.impact={x:dir?.x??0,y:dir?.y??0};
  e.flash=critical||options.finisher?.23:.20;e.hurtTimer=.22;
  const push=e.type==='boss'?30:options.finisher?280:critical?245:175;
  e.knock={x:dir.x*push,y:dir.y*push};
  if(proc&&p.leech>0&&!(p.statuses?.rot>0))p.hp=Math.min(p.maxHp,p.hp+d*p.leech);
  if(proc){
   // Keep heavy contacts distinct without freezing every ordinary projectile.
   const pause=options.finisher ? .061 : critical ? .046 : options.melee ? .029 : .013;
   this.hitstop=Math.max(this.hitstop,pause);
   this.shake=Math.max(this.shake,options.finisher?6:critical?5:options.melee?3:1.5);
   this.playSound(critical?'crit':'hit');
  }
  const dealt=Math.max(0,hpBefore-e.hp);
  if(dealt){
   if(this.standardDungeon&&p.kind==='mage'&&proc&&options.magic&&p.hitCount%3===0){
    p.shield=Math.max(p.shield||0,11);
   }
   if(options.brands&&e.hp>0)e.sigilTime=2;
   if(p.kind==='warrior'&&options.melee)p.bladeGuard=Math.max(p.bladeGuard||0,options.finisher ? .9 : .6);
   e.numberLane=((e.numberLane??1)+1)%3;
   this.createEffect('text',e.x+(e.numberLane-1)*17,e.y-e.radius-36,(critical?'KRIT ':'')+dealt,critical?'#ffde86':'#fff1bf',critical?.68:.45);
   this.effects.at(-1).drift=(e.numberLane-1)*14;
  }
  if(proc){
   const style=impactStyle(p.kind,critical,!!options.finisher);
   this.effects.push({type:'impact',kind:p.kind,critical,finisher:!!options.finisher,
    x:e.x,y:e.y,angle:Math.atan2(dir.y,dir.x),seed:this.attackSequence,
    color:style.core,radius:style.radius,life:style.duration,maxLife:style.duration});
   if(this.effects.length>110)this.effects.shift();
  }
  if(proc&&e.hp>0&&p.kind==='mage'){
    if(p.specialization==='pyromancer')e.burn=Math.max(e.burn||0,4);
    if(p.specialization==='cryomancer')e.slow=Math.max(e.slow||0,2.4);
    if(p.specialization==='standard'&&p.hitCount%3===0){
     const chain=this.enemies.find(n=>n!==e&&n.hp>0&&distance(n,e)<175);
     if(chain){this.createEffect('lightning',e.x,e.y,'#bf9af5',.24,60,Math.atan2(chain.y-e.y,chain.x-e.x));
      this.hitEnemy(chain,Math.max(1,d*.38),dir,{proc:false,magic:true});}
    }
   }
   if(proc&&e.hp>0){afterHit(this,e,d,critical,dir);afterTowerRelicHit(this,e,d);onBuildHit(this,e,{proc,magic:options.magic})}
  if(e.hp<=0)this.killEnemy(e);
 }
 killEnemy(e){
  if(e.deadHandled)return;
  e.deadHandled=true;e.hp=0;practice(this.player);
  // Track the actual boss variant, not every non-tower boss as "Schleimkönig".
  const bossName=e.type!=='boss'?undefined:e.boss?.name||
   (e.boss?.variant==='warden'?'DER RUNENWÄCHTER':'DER SCHLEIMKÖNIG');
  recordEnemyKill(this.progress.statistics,this.runStatistics,e.type,bossName);
  if(e.type==='boss'){
   const loot=this.dropGear(e.x+38,e.y+18,true,true);
   if(this.journey){
    const relic=trophy(this.random,this.player.kind,this.region.id);
    this.journey.prize=loot;this.journey.trophy=relic;
    this.loot.push({x:e.x-40,y:e.y,type:'gear',item:relic,picked:false});
   }
   for(const add of this.enemies)if(add!==e&&add.homeRoom===e.homeRoom)add.hp=0;
   this.projectiles=this.projectiles.filter(p=>!p.hostile);
  }
  const reward=Math.round(ENEMY_DATA[e.type].reward*(e.elite?3:1)*(this.servant?.kind==='imp'?1.3:1));
  this.loot.push({x:e.x,y:e.y,type:'coin',value:this.journey||this.rift?Math.round((e.type==='boss'?8:e.elite?4:1)*(this.servant?.kind==='imp'?1.3:1)):reward,picked:false});
  if(e.elite){
   this.progress.eliteKills=(this.progress.eliteKills||0)+1;
   this.dropGear(e.x+25,e.y,true);
  }else if(e.type!=='boss'&&this.random()<(this.tower?.08:this.journey?.022:.065))this.dropGear(e.x+18,e.y);
  if(this.random()<.19)this.loot.push({x:e.x+14,y:e.y+8,type:'heal',value:18,picked:false});
  if(e.eliteMod==='volatile'){
   this.hazards.push({x:e.x,y:e.y,radius:105,time:.48,maxTime:.48,damage:27});
   this.createEffect('ring',e.x,e.y,'#ff7557',.48,105);
  }
  onKill(this,e);
  if(e.type!=='boss')towerRelicKill(this);
  this.effects.push({type:'death',wolf:e.wolf,campaignArt:e.campaignArt,bossView:e.boss?(e.boss.charge?.dir||e.boss.telegraph?.dir||(e.strikeLeft>0&&e.strikeDir)||e.gaze):undefined,impact:e.impact,lastFacing:e.lockedAim||e.strikeAim||e.lastFacing,kind:e.type==='boss'?(e.boss?.variant==='sovereign'?'sovereign':e.boss?.variant==='tower'?'tower'+e.boss.floor:e.boss?.variant==='warden'?'warden':'slimeking'):e.type,
   x:e.x,y:e.y,radius:e.radius,elite:e.elite,phaseTwo:e.boss?.phase===2,
   color:'#d9e5e9',life:e.type==='boss'?.85:.58,maxLife:e.type==='boss'?.85:.58});
  this.createEffect('burst',e.x,e.y,e.elite?'#ffca8c':'#b6f2bf',.56,40);
  this.playSound(e.type==='boss'?'bossDown':'enemyDown');
 }
 inflictStatus(){
  const p=this.player;if(!p?.statuses||this.random()>.42)return;
  const enemy=this.enemies.filter(e=>e.hp>0&&distance(e,p)<375)
   .sort((a,b)=>distance(a,p)-distance(b,p))[0];
  if(!enemy)return;
  const byType={mushroom:'poison',cultist:'burn',sentinel:'stun',brute:'slow',
   wraith:'mark',hexer:'rot',scout:'slow',archer:'poison'};
  const kind=byType[enemy.type];if(!kind)return;
  p.statuses[kind]=Math.max(p.statuses[kind]||0,kind==='mark'?6:kind==='stun'?.45:kind==='rot'?4:3.4);
  if(kind==='mark')p.statuses.markSource=enemy;
  const names={poison:'GIFT',burn:'BRENNEN',stun:'BETÄUBT',slow:'VERLANGSAMT',rot:'FÄULNIS',mark:'TODESMARKE'};
  this.createEffect('text',p.x,p.y-64,names[kind],'#eac18a',.9);
 }
 tickPlayerStatuses(dt){
  const p=this.player,fx=p?.statuses;if(!fx)return;
  for(const kind of ['poison','burn','stun','slow','rot','mark'])
   fx[kind]=Math.max(0,(fx[kind]||0)-dt);
  if(fx.markSource?.deadHandled||fx.markSource?.hp<=0){fx.mark=0;fx.markSource=null;}
  fx.damageAccum=(fx.damageAccum||0)+((fx.poison>0?2:0)+(fx.burn>0?4:0))*dt;
  const damage=Math.floor(fx.damageAccum);
  if(damage>0){
   fx.damageAccum-=damage;p.hp=Math.max(0,p.hp-damage);
   recordDamage(this.progress.statistics,this.runStatistics,damage,'taken');
   if(p.hp<=0){this.finish(false);return;}
  }
  if(fx.markSource&&fx.mark<=0){
   fx.markSource=null;
   const impact=Math.ceil(p.maxHp*.34);
   p.hp=Math.max(0,p.hp-impact);
   recordDamage(this.progress.statistics,this.runStatistics,impact,'taken');
   this.createEffect('ring',p.x,p.y,'#c764d5',.7,72);
   if(p.hp<=0)this.finish(false);
  }
 }
 hurt(damage,dir){
  const p=this.player;
  if(p.invulnerable>0){
   if(p.dashTimer>0&&!p.dodgeConfirmed&&damage>0){
    p.dodgeConfirmed=true;
    this.createEffect('text',p.x,p.y-52,'AUSGEWICHEN','#90ffdf',.48);
    this.createEffect('ring',p.x,p.y,'#90ffdf',.23,31);
    this.playSound('evade');
   }
   return;
  }
  const stance=p.kind==='warrior'&&p.bladeGuard>0 ? .60 : 1;
  if(p.build&&p.kind==="warrior")p.charge=Math.min(p.chargeMax,p.charge+6);
  const reduced=Math.max(1,Math.round(damage*(1-p.guard)*stance));
  const blocked=Math.min(reduced,p.shield||0);
  p.shield=Math.max(0,(p.shield||0)-blocked);
  const actual=reduced-blocked;
  if(actual>0)this.hitsTaken++;
  if(actual>0&&this.runMode==='nohit')p.hp=0;
  if(actual>0)this.inflictStatus();
  if(actual>0&&p.kind==='glasscannon'){
   const sacrifice=Math.min(7,Math.max(0,p.maxHp-20));
   p.crystalDebt=(p.crystalDebt||0)+sacrifice;
   p.maxHp-=sacrifice;p.hp=Math.min(p.hp,p.maxHp);
   p.damage*=1+.08*sacrifice/7;
   this.createEffect('ring',p.x,p.y,'#e7abff',.33,51);
  }
  recordDamage(this.progress.statistics,this.runStatistics,actual,'taken');
  p.hp=Math.max(0,p.hp-actual);
  p.invulnerable=.78;p.hurtTimer=.34;
  if(actual>0&&HERO_KINDS.includes(p.kind)&&p.heroAction?.clip!=='special'){p.heroAction=null;p.attackTimer=0;}
  if(actual>0&&p.kind==='warrior'&&p.knightAction?.clip!=='special'){
   p.knightAction=null;p.attackTimer=0;
  }
  this.shake=Math.max(this.shake,actual?7:3);
  this.hitstop=Math.max(this.hitstop,actual?.05:.024);
  this.createEffect('text',p.x,p.y-32,actual?'-'+actual:'BLOCK','#ff9a91',.75);
  this.createEffect('burst',p.x,p.y,'#ff8397',.4,24);
  this.createEffect('ring',p.x,p.y,'#ffb6aa',.26,34);
  if(actual>0){onHurt(this,actual);onBuildHurt(this,actual);}
  this.playSound(actual?'hurt':'block');
  // No-hit is absolute: a resurrection relic cannot undo an actual hit.
  if(p.hp<=0&&(this.runMode==='nohit'||!towerRelicSave(this)))this.finish(false);
 }
 updateHazards(dt){
  for(const h of this.hazards){
   h.time-=dt;
   if(h.time<=0&&!h.done){
    h.done=true;
    this.createEffect('ring',h.x,h.y,h.color||'#f9b184',.65,h.radius);
    if(distance(this.player,h)<h.radius+this.player.radius)
     this.hurt(h.damage,{x:0,y:0});
   }
  }
  this.hazards=this.hazards.filter(h=>h.time>-.45);
 }
 updateEnemies(dt){
  const p=this.player;
  for(const e of this.enemies){
   if(e.hp<=0)continue;
   if(e.sigilTime>0)e.sigilTime=Math.max(0,e.sigilTime-dt);
   e.moving=false;e.attackTimer=Math.max(0,(e.attackTimer||0)-dt);
   if(!e.attackTimer)e.strikeAim=null;
   e.castTimer=Math.max(0,(e.castTimer||0)-dt);
   e.hurtTimer=Math.max(0,(e.hurtTimer||0)-dt);
   const hpBeforeStatus=e.hp;
   statusTick(this,e,dt);
   recordDamage(this.progress.statistics,this.runStatistics,Math.max(0,hpBeforeStatus-e.hp),'dealt');
   if(e.hp<=0)continue;
   if(e.type==='boss'&&e.boss){
    const warning=e.boss.telegraph;
    e.arrival=Math.max(0,(e.arrival||0)-dt);
    e.gaze=normalized(p.x-e.x,p.y-e.y);
    e.strikeLeft=Math.max(0,(e.strikeLeft||0)-dt);
    pattern(this,e,dt);updateBoss(this,e,dt);
    if(warning&&!e.boss.telegraph&&e.boss.transition<=0){
     e.strikeLeft=.32;e.strikeDir=warning.dir;e.strikeType=warning.type;
    }
    if(this.mode!=='playing')return;
    continue;
   }
   e.elapsed+=dt;e.flash=Math.max(0,e.flash-dt);e.cooldown-=dt;
   e.guardTime=Math.max(0,(e.guardTime||0)-dt);
    e.speedBuff=Math.max(0,(e.speedBuff||0)-dt);
   if(e.patrol&&patrol(this,e,dt))continue;
   if(updateEncounterEnemy(this,e,dt))continue;
   if(updateTowerEnemy(this,e,dt))continue;
   if(e.elite){
    e.eliteShot-=dt;
    if(e.eliteShot<=.42&&e.eliteAim==null&&distance(e,p)<375&&hasLineOfSight(this.dungeon,e.x,e.y,p.x,p.y,true)){
     e.eliteAim=Math.atan2(p.y-e.y,p.x-e.x);e.eliteShot=.42;
    }
    if(e.eliteShot<=0&&e.eliteAim!=null){
     const base=e.eliteAim;e.eliteAim=null;
     for(const delta of e.eliteMod==='arcane'?[-.24,0,.24]:[0]){
      const a=base+delta;
      this.spawnProjectile(e.x,e.y,{x:Math.cos(a),y:Math.sin(a)},e.damage*.65,false,true,235);
     }
     this.createEffect('ring',e.x,e.y,'#ffc37f',.35,32);
     e.eliteShot=2.5;
    }
   }
   const dx=p.x-e.x,dy=p.y-e.y,dist=Math.hypot(dx,dy)||1;
   const dir={x:dx/dist,y:dy/dist};
   if(e.windup>0){
    e.castTimer=Math.max(e.castTimer,.18);
    e.windup-=dt;
    if(e.windup<=0){
     if(e.attackType==='melee'){
      // The enemy deliberately stops just outside physical collision distance.
      // A short, visible swing must still connect with a stationary player.
      const reach=meleeReach(e,p);
      if(meleeArcContains(e,p,e.lockedAim,reach)&&hasLineOfSight(this.dungeon,e.x,e.y,p.x,p.y,true)){
       const before=p.hp;
       this.hurt(e.damage,normalized(p.x-e.x,p.y-e.y));
       if(e.eliteMod==='vampiric'&&p.hp<before)e.hp=Math.min(e.maxHp,e.hp+8);
      }
      e.attackTimer=.24;
      e.attackType=null;
      e.cooldown=e.elite?1.0:this.tower?towerEnemyRecovery(this.floorDepth):1.15;
     }else if(e.type==='boss'){
      for(let i=-2;i<=2;i++){
       const a=Math.atan2(dir.y,dir.x)+i*.18;
       this.spawnProjectile(e.x,e.y,{x:Math.cos(a),y:Math.sin(a)},e.damage,false,true);
      }
      this.createEffect('ring',e.x,e.y,'#ff789e',.55,95);
     }else if(e.type==='archer'||e.type==='cultist'||rangedEncounterType(e.type)){
      if(hasLineOfSight(this.dungeon,e.x,e.y,p.x,p.y,true)){
       this.spawnProjectile(e.x,e.y,e.lockedAim||dir,e.damage,false,true);e.attackTimer=.24;
      }
     }
     e.strikeAim=e.lockedAim;e.lastFacing=e.lockedAim||e.lastFacing;e.lockedAim=null;e.windupMax=0;
     e.cooldown=e.type==='boss'?2.3:this.tower?towerEnemyRecovery(this.floorDepth,true):1.75;
    }
   }else{
    const ranged=['archer','cultist'].includes(e.type)||rangedEncounterType(e.type);
    let steering=enemySteering(this,e,p,dt,ranged);
    if(!ranged)steering=flankVector(this,e,p,steering,dt);
    const separated=separateEnemies(this,e,steering);
    const reposition=ranged?(!steering.clear||dist<165||dist>300||e.elapsed%2.8<1.35):
     dist>e.radius+p.radius+8;
    if(reposition){
     const amount=e.speed*dt*(e.speedBuff>0?1.28:1);
     const speedFactor=e.slow>0?.58:1;
     const nx=separated.x*amount*speedFactor+e.knock.x*dt,
      ny=separated.y*amount*speedFactor+e.knock.y*dt;
     // Enemies do not cross walls or sealed doors.
     this.move(e,nx,ny);
    }
    if(e.cooldown<=0){
     if(ranged&&dist<500&&steering.clear){
      e.windup=e.type==='boss'?.8:this.tower?towerEnemyWindup(this.floorDepth):.58;
      e.windupMax=e.windup;lockEnemyAim(e,p);e.cooldown=99;
      this.createEffect('ring',e.x,e.y,e.type==='boss'?'#ff6f83':'#ecc5ff',e.windup,37);
     }else if(!ranged&&
      dist<=meleeReach(e,p)&&
      hasLineOfSight(this.dungeon,e.x,e.y,p.x,p.y,true)){
      // Attack windup is independent of movement or player input.
      // Previously enemies stopped at +8px, but contact damage required +3px:
      // standing still made them wait forever without attacking.
      e.attackType='melee';e.windup=this.tower?Math.max(.26,.30-(this.floorDepth-1)*.004):.3;
      e.windupMax=e.windup;lockEnemyAim(e,p);e.castTimer=e.windup;e.cooldown=99;
      this.createEffect('ring',e.x,e.y,'#ffb887',.32,e.radius+17);
     }
    }
   }
   e.knock.x*=Math.pow(.025,dt);e.knock.y*=Math.pow(.025,dt);
  }
  this.enemies=this.enemies.filter(e=>e.hp>0);
 }
 updateProjectiles(dt){
  const p=this.player;
  for(const b of this.projectiles){
   if(b.flask){
    b.flight=Math.max(0,b.flight-dt);
    const progress=1-b.flight/b.flightTotal;
    b.x=b.startX+(b.targetX-b.startX)*progress;
    b.y=b.startY+(b.targetY-b.startY)*progress;
    b.arcHeight=flaskArc(progress,b.large);
    if(b.flight<=0){if(!b.hostile)breakNearby(this,b,32);this.detonateFlask(b)}
    continue;
   }
   b.life-=dt;if(b.life<=0)continue;
   const launch=b.launchStart,x0=b.x,y0=b.y;delete b.launchStart;
   b.x+=b.vx*dt;b.y+=b.vy*dt;
   if(b.magic&&!b.hostile){
    b.trailClock=(b.trailClock||0)-dt;
    if(b.trailClock<=0){
     this.createEffect('ember',b.x-b.vx*.025,b.y-(b.visualHeight||0)-b.vy*.025,b.spellColor||(b.summonShot==='spirit'?'#b5afff':b.summonShot==='imp'?'#ffa16c':'#efad7c'),.26,10);
     b.trailClock=.078;
    }
   }
   const locked=encounterLocked(this);
   if(this.dungeon.isBlocked(b.x,b.y,locked)||
      !hasLineOfSight(this.dungeon,x0,y0,b.x,b.y,locked)||
      (launch&&(this.dungeon.isBlocked(x0,y0,locked)||
       !hasLineOfSight(this.dungeon,launch.x,launch.y,x0,y0,locked)))){
    if(b.magic&&!b.hostile)this.createEffect('burst',b.x,b.y,'#e4b5ff',.28,22);
    b.life=0;continue;
   }
   if(b.hostile){
    if(contactFraction(x0,y0,b.x,b.y,p,b.radius+p.radius)<=1){this.hurt(b.damage,normalized(b.vx,b.vy));b.life=0}
   }else{
    breakNearby(this,b,b.radius||4);
    // The barrel and flight can point in different directions. Test both
    // segments in order, even when one tick crosses several small enemies.
    const contacts=[];
    for(const e of this.enemies){
     if(e.hp<=0||b.hitIds?.has(e))continue;
     const radius=b.radius+e.radius;
     const barrel=launch?contactFraction(launch.x,launch.y,x0,y0,e,radius):Infinity;
     const t=barrel<=1?barrel-1:contactFraction(x0,y0,b.x,b.y,e,radius);
     if(t<=1)contacts.push({e,t});
    }
    contacts.sort((a,b)=>a.t-b.t);
    for(const {e} of contacts){
     if(e.hp<=0)continue;
     const precision=b.rifle&&distance(p,e)>=180 ? 1.12 : 1;
     this.hitEnemy(e,b.damage*precision,normalized(b.vx,b.vy),{magic:b.magic,charged:b.charged,brands:b.brands,companion:!!b.summonShot});
      if(b.alchemy){
       this.createEffect('ring',e.x,e.y,b.alchemy==='burn'?'#ff9a61':b.alchemy==='poison'?'#a0e688':'#9fddff',.36,86);
       for(const other of [...this.enemies])if(other.hp>0&&distance(other,e)<85){
        if(other!==e)this.hitEnemy(other,b.damage*.55,normalized(b.vx,b.vy),{proc:false});
        if(b.alchemy==='burn')other.burn=Math.max(other.burn||0,3.4);
        else if(b.alchemy==='poison')other.poison=Math.max(other.poison||0,4);
        else other.slow=Math.max(other.slow||0,2.7);
       }
      }
     if(b.magic&&!b.hostile){
      this.createEffect('ring',e.x,e.y,'#eac8ff',.24,31);
      this.createEffect('ember',e.x+12,e.y-14,'#ffc18f',.30,13);
     }
     if(p.specialization==='pyromancer'&&b.magic&&e.hp>0)e.burn=Math.max(e.burn||0,2.5);
     if(b.pierce>1){b.pierce--;b.hitIds.add(e);
      this.createEffect('burst',e.x,e.y,'#c5f19f',.24,16);
     }else b.life=0;
     if(b.magicSplash){
      const arcane=this.standardDungeon&&p.kind==='mage';
      const radius=arcane?95:65;
      for(const n of this.enemies)if(n!==e&&n.hp>0&&distance(n,e)<radius&&(!arcane||hasLineOfSight(this.dungeon,e.x,e.y,n.x,n.y,true)))
       this.hitEnemy(n,b.damage*(arcane ? .60 : .48),normalized(n.x-e.x,n.y-e.y),{magic:arcane,companion:!!b.summonShot});
     }
     if(b.life<=0)break;
    }
   }
  }
  this.projectiles=this.projectiles.filter(b=>b.life>0);
 }
 offerUpgrades(){
  this.upgradeChoices=chooseUpgrades(this.random,3);
  const classOptions=pickRunUpgrades(this.random,this.player.kind,this.player.upgradeIds);
  if(classOptions.length)this.upgradeChoices[0]=classOptions[0];
  this.mode='upgrade';this.notify();
 }
 selectUpgrade(id){
  if(this.mode!=='upgrade'||!this.upgradeChoices.some(u=>u.id===id))return;
  const p=this.player;p.upgradeIds.push(id);
  switch(id){
   case 'power':p.damage*=p.upgradeIds.filter(x=>x==='power').length<=3?1.12:1.05;break;
   case 'fury':p.attackDelay=Math.max(CLASSES[p.kind].cooldown*.58,p.attackDelay*.92);break;
   case 'stride':p.speed*=1.12;break;case 'heart':p.maxHp+=30;if(!(p.statuses?.rot>0))p.hp=Math.min(p.maxHp,p.hp+35);break;
   case 'guard':p.guard=Math.min(.65,p.guard+.1);break;
   case 'reach':p.reach*=1.2;break;
   case 'leech':p.leech+=.06;break;
   case 'crit':p.crit=Math.min(.8,p.crit+.12);break;
   case 'bolt':break;
   case 'shockwave':case 'fortress':case 'trueshot':case 'multishot':
   case 'wildfire':case 'arcaneBloom':break;
  }
  this.mode='playing';this.upgradeChoices=[];this.notify();
 }
 createEffect(type,x,y,color,life,radius=20,angle=0){
  const effect=type==='text'?{type,x,y,text:String(color),color:life,life:radius,maxLife:radius,radius:20,angle:0}:{type,x,y,color,life,maxLife:life,radius,angle};
  this.effects.push(effect);if(this.effects.length>110)this.effects.shift();
 }
 advanceFloor(){
  if(!this.tower)this.progress.bossKills++;
  this.floorDepth++;
  this.progress.deepestFloor=Math.max(this.progress.deepestFloor||1,this.floorDepth);
  this.progress.bestRooms=Math.max(this.progress.bestRooms,this.clearCount);
  const seed=this.tower?towerFloorSeed(this.runSeed,this.floorDepth):
   (this.dungeon.seed^(this.floorDepth*0x9e3779b9))>>>0;
  this.dungeon=this.journey?.targets?woodland(seed,this.journey,mission.continuation):generateDungeon(seed,this.tower?{tower:true,biome:this.currentTowerStage().biome,floor:this.floorDepth}:{});
  for(const id of this.dungeon.rooms[0].links)if(this.dungeon.rooms[id].type!=='secret')
   this.dungeon.rooms[id].discovered=true;
  this.player.x=this.dungeon.start.x;this.player.y=this.dungeon.start.y;
  if(this.servant){this.servant.x=this.player.x-35;this.servant.y=this.player.y-25;
    this.servant.path=[];this.servant.pathClock=0;this.servant.stuckClock=0;this.servant.companionAction=null;}
  if(!(this.player.statuses?.rot>0))this.player.hp=Math.min(this.player.maxHp,this.player.hp+Math.round(this.player.maxHp*(this.tower?.15:.32)));
  if(this.tower&&this.player.kind==='glasscannon'&&this.player.crystalDebt>0){
   const restored=Math.min(14,this.player.crystalDebt);
   this.player.maxHp+=restored;this.player.crystalDebt-=restored;
  }
  this.player.invulnerable=1.5;this.player.dashCooldown=0;
  this.enemies=[];this.projectiles=[];this.loot=[];this.hazards=[];this.effects=[];this.libraryKey=false;
  if(this.player.impulses)this.player.impulses=[];
  this.clearCount=0;this.bossDefeated=false;this.exitPortal=null;this.hitstop=0;this.mode='playing';
  this.giant=null;this.puddles=[];
  this.stageStartedAt=this.time;this.stageHazardClock=8;towerRelicFloor(this);
  this.camera.x=this.player.x-this.camera.w/2;this.camera.y=this.player.y-this.camera.h/2;
  this.createEffect('text',this.player.x,this.player.y-70,'ETAGE '+this.floorDepth,
   this.tower?this.currentTowerStage().color:'#b5dfc7',1.5);
  this.saveStatistics();this.notify();
 }
 finish(won){
  if(this.mode!=='playing')return;
  if(won&&this.tower){
   const duration=Math.max(1,Math.ceil(this.time-this.stageStartedAt));
   this.progress.towerStageRecords??={};
   const record=this.progress.towerStageRecords[this.floorDepth];
   if(!record||duration<record)this.progress.towerStageRecords[this.floorDepth]=duration;
   this.runCoins+=towerWinReward(this.floorDepth);
   this.progress.towerBest=Math.max(this.progress.towerBest||0,this.floorDepth);
   this.progress.bossKills++;
   if(this.floorDepth<TOWER_LENGTH){
    this.achievementsEarned=[];
    this.mode='stageclear';
    this.saveStatistics();this.notify();return;
   }
   this.progress.towerWins=(this.progress.towerWins||0)+1;
   const oldBest=this.progress.towerBestTime||0;
   this.towerNewRecord=!oldBest||this.time<oldBest;
   if(this.towerNewRecord)this.progress.towerBestTime=Math.ceil(this.time);
   this.progress.towerLastTime=Math.ceil(this.time);
   for(let i=0;i<34;i++){
    const a=i*Math.PI*2/34,r=55+(i%8)*23;
    this.createEffect('spark',this.player.x+Math.cos(a)*r,this.player.y+Math.sin(a)*r,
      i%2?'#ffe3a0':'#d3b0ff',2.2,8);
   }
   this.playSound('bossDown');
  }else if(won&&this.endless){this.advanceFloor();return}
  if(!won&&this.player.kind==='warrior'){
   this.player.knightAction=null;this.player.knightDeathElapsed=0;
   this.player.knightDeathDirection={...this.player.direction};
  }
  if(!won&&HERO_KINDS.includes(this.player.kind)){
   this.player.heroAction=null;this.player.heroDeathElapsed=0;this.player.heroDeathDirection={...this.player.direction};
  }
  this.mode=won?'victory':'dead';
  this.progress.runs++;
  if(won&&this.runMode==='nohit'&&this.hitsTaken===0)this.progress.noHitWins=(this.progress.noHitWins||0)+1;
  finishRunStatistics(this.progress.statistics,this.runStatistics,won,this.time,this.floorDepth,this.clearCount);
  this.runStatistics=null;
  if(won&&!this.tower&&(!(this.rift||this.journey)||this.bossDefeated))this.progress.bossKills++;
  if(this.tower)this.progress.towerBest=Math.max(this.progress.towerBest||0,won?TOWER_LENGTH:this.floorDepth-1);
  this.progress.deepestFloor=Math.max(this.progress.deepestFloor||1,this.floorDepth);
  const reward=this.tower&&won?550:won?120:0;
  const earned=this.journey?(won?this.journey.gold:0)+Math.floor(Math.min(22,this.runCoins)*(won?1:.4)):
   this.rift?(won?30+this.rift.rank*2:0)+Math.floor(Math.min(22,this.runCoins)*(won?1:.4)):
   this.progress.persist?challengeReward((won?(this.tower?115:27):0)+Math.floor(Math.min(this.tower?110:40,this.runCoins)*(won?1:.35)),this.runMode):
   challengeReward(won?this.runCoins+reward:Math.floor(this.runCoins*.65),this.runMode);
  this.progress.gold+=earned;
  this.progress.bestRooms=Math.max(this.progress.bestRooms,this.clearCount);
  this.achievementsEarned=awardAchievements(this.progress);
  if(this.progress.persist)this.achievementsEarned=this.achievementsEarned.map(a=>{
   const reward=Math.ceil(a.reward/4);this.progress.gold-=a.reward-reward;return {...a,reward};
  });
  this.earnedGold=earned+this.achievementsEarned.reduce((n,a)=>n+a.reward,0);
  this.saveStatistics();this.notify();
 }
 getActiveBoss(){return this.enemies.find(e=>e.type==='boss'&&e.hp>0)||null}
 getHud(){
  if(!this.player)return null;
  return {className:CLASSES[this.player.kind].name,hp:Math.ceil(this.player.hp),maxHp:this.player.maxHp,
   inventory:this.player.inventory.length,biome:this.dungeon.roomAt(this.player.x,this.player.y)?.biome||'crypt',
   totalRooms:this.dungeon.rooms.length,
   floor:this.floorDepth,challenge:this.runMode,endless:this.endless,tower:this.tower,stageName:this.tower?this.currentTowerStage().name:null,
   relics:this.towerRelics.length,bestTime:this.progress.towerBestTime||0,shield:this.player.shield||0,
   rooms:this.clearCount,remaining:this.dungeon.rooms.length-1-this.clearCount,coins:this.runCoins,ability:this.player.abilityCooldown,
   dash:this.player.dashCooldown,time:this.time,seed:this.dungeon.seed,
   boss:(()=>{const e=this.getActiveBoss();return e?{name:e.boss.name|| (e.boss.variant==='warden'?'DER RUNENWÄCHTER':'DER SCHLEIMKÖNIG'),
    hp:Math.ceil(e.hp),maxHp:e.maxHp,phase:e.boss.phase,
    transitioning:e.boss.transition>0,attack:e.boss.telegraph?.type|| (e.boss.charge?'charge':null)}:null})()};
 }
}
