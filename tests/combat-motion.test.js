import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {defaultProgress} from '../src/progression.js';
import {CLASSES} from '../src/data.js';
import {heroPose} from '../src/hero-animation.js';
import {knightPose} from '../src/knight-animation.js';
import {stridePose} from '../src/combat-motion.js';
const dirs=Array.from({length:8},(_,n)=>({x:-Math.sin(n*Math.PI/4),y:Math.cos(n*Math.PI/4)}));
const dot=(a,b)=>a.x*b.x+a.y*b.y;
const pose=p=>p.kind==='warrior'?knightPose(p):heroPose(p);
for(const kind of Object.keys(CLASSES)){
 test(kind+' · 64 move/aim pairs × run, dash, special, dash special and interrupts',()=>{
  let move,aim,fire,special,dash,count;
  const input={movement:()=>move,aiming:()=>aim,attacking:()=>fire&&kind!=='alchemist',
   consumeDash:()=>dash,consumeAbility:()=>special,consumeLobRelease:()=>fire&&kind==='alchemist',
   lobTarget:p=>({x:p.x+aim.x*230,y:p.y+aim.y*230})};
  const g=new Game(defaultProgress(),input);g.start(kind,5);
  const initial=structuredClone(g.player);
  g.dungeon.canMove=()=>true;
  for(const name of ['resolveHeroAttack','resolveHeroSpecial','resolveKnightStrike','resolveKnightSpecial']){
   const resolve=g[name];g[name]=function(a){count++;return resolve.call(this,a)};
  }
  for(const [i,d] of dirs.entries())for(const [j,target] of dirs.entries()){
   for(const ult of [false,true])for(const timing of ['walk','same','after','before']){
    const label=[kind,i,j,ult,timing].join('/');
    const p=g.player=structuredClone(initial);
    g.enemies=[];g.projectiles=[];g.effects=[];g.mode='playing';
    count=0;move=d;aim=target;fire=special=dash=false;
    const tick=()=>g.update(1/60);
    tick();assert.ok(p.moving,label);
    dash=timing==='before';
    if(dash){tick();assert.equal(pose(p).clip,'dash',label)}
    dash=timing==='same';fire=!ult;special=ult;tick();
    const a=p.heroAction||p.knightAction;
    assert.ok(a,label);assert.equal(a.clip==='special',ult,label);
    fire=special=false;dash=timing==='after';tick();dash=false;
    const sample=pose(p),legs=stridePose(p,sample);
    assert.ok(dot(sample.direction,aim)>.999,label);
    assert.equal(legs.back,dot(move,aim)<-.3,label);
    assert.equal(legs.row,(i+(legs.back?4:0))%8,label);
    assert.equal(legs.dash,timing!=='walk',label);
    const phase=p.walkDistance;
    for(let n=0;n<6;n++)tick();
    if(timing!=='walk'){
     assert.equal(p.walkDistance,phase,label);
     assert.ok(p.dashTimer>0&&a.fired,label);
     assert.ok(dot(p.dashVector,d)>.999,label);
    }else assert.notEqual(p.walkDistance,phase,label);
    for(let n=0;n<38;n++)tick();
    assert.equal(count,1,label);assert.ok(a.fired,label);
    assert.equal(pose(p).clip,'walk',label);
    move={x:0,y:0};tick();if(pose(p).clip==='recovery'){assert.equal(kind,'warrior');for(let n=0;n<8;n++)tick()}assert.equal(pose(p).clip,'idle',label);
   }
  }
 });
}

import {Input} from '../src/input.js';
import {rangerPose} from '../src/ranger.js';
import {rifleShot} from '../src/glass-rifleman.js';
test('keyboard fire locks aim until release, right stick overrides it',()=>{
 const input=Object.assign(Object.create(Input.prototype),{keys:new Set(['KeyD','KeyF']),stick:{x:0,y:0},mouse:{}});
 assert.equal(input.aiming().x,1);
 input.keys.delete('KeyD');input.keys.add('KeyA');
 assert.equal(input.movement().x,-1);assert.equal(input.aiming().x,1);
 input.padAim={x:0,y:1};assert.equal(input.aiming().y,1);
 input.padAim=null;input.keys.delete('KeyF');assert.equal(input.aiming().x,-1);
});
test('held bow and rifle stay on target between shots in eight directions',()=>{
 for(const [row,direction] of dirs.entries()){
  const p={x:0,y:0,hp:1,moving:true,direction,weaponRaise:1,touchAiming:true};
  const bow=rangerPose(p,{row,direction,clip:'walk',frame:1,progress:0});
  assert.ok(dot(direction,{x:Math.cos(bow.angle),y:Math.sin(bow.angle)})>.999);
  const a=rifleShot(p),b=rifleShot(p,{direction,clip:'attack',duration:1,elapsed:.5});
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<.001);
 }
});
