import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {defaultProgress} from '../src/progression.js';
import {heroShot} from '../src/hero-aim.js';
import {alchemistPose,alchemistShot} from '../src/alchemist.js';
import {flaskLanding,flaskRadius} from '../src/alchemist-flask.js';
import {LAB_DIRECTIONS,labSample} from '../src/animation-lab.js';

function fresh(input={}) {
 const game=new Game(defaultProgress(),{
  aiming:()=>({x:-1,y:0}),movement:()=>({x:0,y:0}),attacking:()=>false,
  consumeDash:()=>false,consumeAbility:()=>false,...input
 });
 game.start('alchemist',5);
 return game;
}

test('normal and large flask leave the registered throwing hand once in every direction',()=>{
 for(const special of [false,true]) for(const d of LAB_DIRECTIONS) {
  const g=fresh(),p=g.player;
  p.direction={x:d.x,y:d.y};
  if(special)g.ability();else g.attack();
  const a=p.heroAction;
  const row=alchemistPose(p).row;
  const shot=heroShot(p,{...a,elapsed:a.duration/2});
  p.direction={x:-d.x,y:-d.y};
  g.updateHeroAction(a.duration/2-.001);
  assert.equal(alchemistPose(p).held,true);
  assert.equal(g.projectiles.length,0);
  assert.equal(alchemistPose(p).row,row);
  g.updateHeroAction(.001);
  assert.equal(alchemistPose(p).held,false);
  assert.equal(alchemistPose(p).frame,4);
  const b=g.projectiles[0];
  assert.deepEqual({x:b.startX,y:b.startY-9},shot.mount);
  assert.equal(b.large,special);
  assert.equal(b.damage,p.damage*(special?1.30:.93));
  g.updateHeroAction(1);
  assert.equal(g.projectiles.length,1);
 }
});

test('a queued throw faces its captured destination even after reversing the stick',()=>{
 const g=fresh(),p=g.player;
 p.direction={x:-1,y:0};
 g.alchemyThrowTarget={x:p.x+151,y:p.y+9};
 g.attack();
 g.alchemyThrowTarget.x=p.x-190;
 assert.equal(alchemistPose(p).row,6);
 g.updateHeroAction(1);
 assert.ok(g.projectiles[0].targetX>p.x);
});

test('the colour in hand matches the next recipe and the large mixture leaves the cycle intact',()=>{
 const g=fresh(),p=g.player;
 for(const [recipe,special] of [['burn',false],['poison',true],['poison',false],['frost',false],['burn',false]]){
  assert.equal(alchemistPose(p).recipe,recipe);
  if(special)g.ability();else g.attack();
  assert.equal(alchemistPose(p).recipe,recipe);
  g.updateHeroAction(1);
  assert.equal(g.projectiles.at(-1).alchemy,recipe);
 }
});

test('the reticle and actual landing share the range, wall fallback, and catalyst radius',()=>{
 const g=fresh(),p=g.player,aim={x:1,y:0};
 g.dungeon.canMove=x=>x<=p.x+155;
 for(const [distance,expected] of [[7,65],[99,99],[800,152]]){
  const target={x:p.x+distance,y:p.y};
  const mark=flaskLanding(p,target,aim,false,g.dungeon);
  g.throwFlask('burn',10,false,target,aim);
  const b=g.projectiles.at(-1);
  assert.equal(mark.x,p.x+expected);
  assert.equal(b.targetX,mark.x);assert.equal(b.targetY,mark.y);
 }
 p.upgradeIds=['catalyst'];
 assert.equal(flaskRadius(p,false),91*1.22);
 assert.equal(flaskRadius(p,true),137*1.22);
});

test('aiming while backpedalling keeps the same gait and release direction through the throw',()=>{
 for(const d of LAB_DIRECTIONS){
  const phases=new Set();
  for(let i=0;i<8;i++){
   const {player:p}=labSample('alchemist','aim',d,(i+.01)/8,true);
   p.heroMoveDirection={x:-d.x,y:-d.y};
   const aim=alchemistPose(p);
   assert.equal(aim.clip,'aim');
   phases.add(aim.gait);
   const held=alchemistShot(p);
   assert.ok(Number.isFinite(held.x)&&Number.isFinite(held.y));
   p.heroAction=labSample('alchemist','attack',d,.5).player.heroAction;
   const release=alchemistPose(p);
   assert.equal(release.gait,aim.gait);
   assert.equal(release.row,aim.row);
  }
  assert.equal(phases.size,8);
 }
});

test('pause clears the live aim pose and never releases a held bottle',()=>{
 const g=fresh({attacking:()=>true,lobTarget:p=>({x:p.x+120,y:p.y})});
 g.update(1/60);
 assert.equal(alchemistPose(g.player).clip,'aim');
 g.mode='paused';g.notify();
 assert.equal(alchemistPose(g.player).clip,'idle');
 assert.equal(g.projectiles.length,0);
});
