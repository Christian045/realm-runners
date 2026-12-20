import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {defaultProgress} from '../src/progression.js';
const aim={x:1,y:0};
function scene(kind){
 const g=new Game(defaultProgress(),{movement:()=>({x:0,y:0}),aiming:()=>aim,attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false});
 g.start(kind,734);
 const p=g.player,e={x:p.x+49,y:p.y,type:'slime',radius:16,hp:500,maxHp:500,knock:{x:0,y:0},flash:0};
 g.enemies=[e];return {p,e,g};
}
test('Guard requires contact, expires, and never stacks',()=>{
 const {p,e,g}=scene('warrior');
 p.direction={x:-1,y:0};g.attack();g.updateKnightAction(1);assert.ok(!p.bladeGuard);
 g.hitEnemy(e,10,aim,{melee:true,finisher:true});g.hitEnemy(e,10,aim,{melee:true});
 assert.equal(p.bladeGuard,.9);p.invulnerable=0;g.hurt(20,aim);assert.equal(p.hp,88);
 g.enemies=[];for(let i=0;i<70;i++)g.update(1/60);
 assert.equal(p.bladeGuard,0);g.hurt(20,aim);assert.equal(p.hp,68);
});
test('Only companion damage benefits from an active summoner mark',()=>{
 const {e,g}=scene('summoner');g.tower=true;
 g.attack();g.updateHeroAction(1);assert.equal(g.projectiles.at(-1).brands,true);
 g.hitEnemy(e,10,aim,{brands:true});assert.equal(e.sigilTime,2);
 g.hitEnemy(e,25,aim,{proc:false});assert.equal(e.hp,465);
 g.hitEnemy(e,25,aim,{proc:false,companion:true});assert.equal(e.hp,433);
 e.sigilTime=0;g.hitEnemy(e,25,aim,{proc:false,companion:true});assert.equal(e.hp,408);
});
test('Glass cannon cannot farm damage at minimum maximum health',()=>{
 const {p,g}=scene('glasscannon');p.maxHp=p.hp=20;p.invulnerable=0;
 const before=p.damage;g.hurt(1,aim);assert.equal(p.damage,before);
});
test('Direct flask hits activate critical strikes, puddle ticks do not',()=>{
 const {p,e,g}=scene('alchemist');p.crit=1;
 g.detonateFlask({x:e.x,y:e.y,damage:20,alchemy:'frost'});
 assert.equal(e.hp,466);assert.equal(p.hitCount,1);
 g.updatePuddles(.02);assert.ok(e.hp<466);assert.equal(p.hitCount,1);
});
test('Hunter volley retains seven arrows with controlled point-blank damage',()=>{
 const {p,g}=scene('hunter');g.ability();g.updateHeroAction(1);
 assert.equal(g.projectiles.length,7);
 assert.ok(g.projectiles.every(b=>b.damage<p.damage));
});
test('Mage gains direct damage and retains its three hit chain',()=>{
 const {p,e,g}=scene('mage');assert.equal(p.damage,25);
 const other={...e,x:e.x+55};g.enemies.push(other);
 for(let i=0;i<3;i++)g.hitEnemy(e,p.damage,aim,{magic:true});
 assert.ok(other.hp<500);
});
import {encounterLocked} from '../src/combat-tactics.js';
test('The gap before reinforcements cannot strand the hero behind a closed gate',()=>{
 const {g,p}=scene('hunter');g.enemies=[];
 const d=g.dungeon,gate=d.gates[0],r=d.rooms[gate.a];
 r.visited=true;r.cleared=false;r.reinforcements=3;
 const dx=gate.orientation==='vertical'?1:0,dy=1-dx;
 p.x=gate.x-62*dx;p.y=gate.y-62*dy;
 const before=[p.x,p.y];assert.equal(encounterLocked(g),true);
 g.move(p,16*dx,16*dy);assert.deepEqual([p.x,p.y],before);
 r.reinforcements=0;r.cleared=true;assert.equal(encounterLocked(g),false);
 g.move(p,16*dx,16*dy);assert.notDeepEqual([p.x,p.y],before);
});
import {updateTowerBoss,createTowerBossState,triggerTowerPhase} from '../src/tower-boss.js';
test('Reflected damage can interrupt a charging tower boss on contact',()=>{
 const {g,e}=scene('warrior');
 e.boss=createTowerBossState(3);e.boss.charge={time:.24,dir:{x:-1,y:0}};
 e.damage=12;e.radius=38;e.type='boss';e.flash=0;
 g.hurt=()=>triggerTowerPhase(g,e,2);
 updateTowerBoss(g,e,1/60);
 assert.equal(e.boss.phase,2);assert.equal(e.boss.charge,null);
});
test('Crystal rifle rewards keeping distance at the hit, normal shots stay unchanged',()=>{
 for(const [range,rifle,expected] of [[179,true,100],[180,true,112],[180,false,100]]){
  const {p,e,g}=scene('glasscannon');
  e.x=p.x+range;
  g.spawnProjectile(e.x,e.y,aim,100,false,false,1);
  g.projectiles[0].rifle=rifle;
  g.updateProjectiles(.01);
  assert.equal(500-e.hp,expected);
 }
});
test('Spirit projectiles splash while imp fireballs remain single-target',()=>{
 for(const kind of ['imp','spirit']){
  const {g,e}=scene('summoner'),s=g.servant;s.kind=kind;
  s.x=g.player.x;s.y=g.player.y;
  for(let i=0;i<30&&!g.projectiles.length;i++)g.updateServant(1/60);
  assert.equal(g.projectiles[0].magicSplash,kind==='spirit');
  assert.equal(g.projectiles[0].summonShot,kind);
 }
});
test('Alchemy heals only after three distinct direct hits and respects rot',()=>{
 const {p,e,g}=scene('alchemist');p.hp=70;
 const throwAt=(alchemy,x=e.x)=>g.detonateFlask({x,y:e.y,damage:1,alchemy});
 throwAt('burn');throwAt('burn');throwAt('poison');throwAt('frost',e.x+200);
 assert.equal(p.hp,70);throwAt('frost');assert.equal(p.hp,75);
 p.statuses.rot=1;for(const mix of ['poison','burn','frost'])throwAt(mix);
 assert.equal(p.hp,75);
});
test('Tower transition returns only lost crystal HP, capped at fourteen per floor',()=>{
 const {p,g}=scene('glasscannon');g.tower=true;
 for(let i=0;i<3;i++){p.invulnerable=0;g.hurt(1,aim)}
 assert.equal(p.maxHp,79);
 g.advanceFloor();assert.equal(p.maxHp,93);
 g.advanceFloor();assert.equal(p.maxHp,100);
 g.advanceFloor();assert.equal(p.maxHp,100);
});
