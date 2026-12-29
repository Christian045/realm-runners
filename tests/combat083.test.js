import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {Input} from '../src/input.js';
import {defaultProgress} from '../src/progression.js';
import {MELEE_DOT,meleeReach,meleeArcContains} from '../src/combat-tactics.js';

function setup(kind){
 const input=Object.assign(Object.create(Input.prototype),{
  keys:new Set(),mouse:{},movement:()=>({x:1,y:0}),aiming:()=>({x:1,y:0})
 });
 const g=new Game(defaultProgress(),input);g.start(kind,517);return g;
}
test('An early tap survives recovery once, held attacks do not queue extra shots',()=>{
 const g=setup('hunter'),p=g.player;
 p.attackCooldown=.065;g.input.attackTapQueued=true;
 for(let i=0;i<36;i++)g.update(1/60);
 assert.equal(g.attackSequence,1);
 g.input.keys.add('KeyF');g.update(.016);g.input.keys.clear();
 for(let i=0;i<36;i++)g.update(1/60);
 assert.equal(g.attackSequence,2);
});
test('Dash and special buffer only near the end of cooldown',()=>{
 for(const [key,method] of [['dashQueued','consumeDash'],['abilityQueued','consumeAbility']]){
  const i=setup('mage').input;i[key]=true;
  assert.equal(i[method](false,.016),false);assert.equal(i[method](true,.08),true);
  assert.equal(i[method](true,.016),false);i[key]=true;i[method](false,.016);
  assert.equal(i[method](true,.2),false);
 }
});
for(const kind of ['warrior','hunter','mage','summoner','glasscannon','alchemist']){
 test(kind+' dash preserves pending and released specials',()=>{
  for(const fired of [false,true]){
   const g=setup(kind),p=g.player;p.masteries=['warding'];g.ability();
   if(fired)kind==='warrior'?g.updateKnightAction(.35):g.updateHeroAction(.35);
   g.input.dashQueued=true;g.update(.016);
   assert.ok(p.abilityCooldown>0);assert.equal((p.heroAction||p.knightAction).clip,'special');
   if(kind==='mage')assert.equal(p.shield>=13,fired);
  }
 });
}
test('One dodge cue per dash, ordinary damage immunity stays silent',()=>{
 const g=setup('warrior'),p=g.player;p.invulnerable=.1;g.hurt(20,{x:1,y:0});
 assert.equal(g.effects.filter(f=>f.text==='AUSGEWICHEN').length,0);
 g.input.dashQueued=true;g.update(.016);
 for(let i=0;i<3;i++)g.hurt(20,{x:1,y:0});
 assert.equal(p.hp,p.maxHp);assert.equal(g.effects.filter(f=>f.text==='AUSGEWICHEN').length,1);
});
test('Melee warning extent matches damage at the arc boundary',()=>{
 const e={x:0,y:0,radius:14},p={radius:14},aim={x:1,y:0},r=meleeReach(e,p);
 for(const d of [MELEE_DOT-.01,MELEE_DOT+.01]){
  p.x=(r-.1)*d;p.y=(r-.1)*Math.sqrt(1-d*d);
  assert.equal(meleeArcContains(e,p,aim,r),d>MELEE_DOT);
 }
});
test('A queued directional touch preserves aim until the attack starts',()=>{
 const i=setup('mage').input;i.aiming=Input.prototype.aiming;
 i.attackTapQueued=true;i.attackTapAim={x:-1,y:0};
 assert.equal(i.attacking('mage',false,.016),false);
 assert.equal(i.aiming().x,-1);
 assert.equal(i.attacking('mage',true,.016),true);
 assert.equal(i.aiming().x,1);
});
test('Elite aims before shooting and keeps the announced direction',()=>{
 const g=setup('mage'),p=g.player;
 const r=g.dungeon.rooms.find(r=>r.type==='elite');
 p.x=r.cx;p.y=r.cy;g.entrance(r);
 const e=g.enemies[0];g.enemies=[e];
 Object.assign(e,{x:p.x-100,y:p.y,type:'slime',elite:true,eliteMod:'swift',eliteShot:.02,speed:0,cooldown:10,specialCooldown:10});
 g.updateEnemies(.02);assert.equal(g.projectiles.length,0);assert.equal(e.eliteAim,0);
 p.y+=70;
 for(let i=0;i<23;i++)g.updateEnemies(.02);
 assert.equal(g.projectiles.length,1);assert.equal(g.projectiles[0].vy,0);
});
