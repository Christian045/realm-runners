import test from 'node:test';
import assert from 'node:assert/strict';
import {bosses,bossIndex,bossPose} from '../src/boss-art.js';
import {createTowerBossState} from '../src/tower-boss.js';
import {spriteIdentity} from '../src/sprites.js';
test('all twelve bosses retain their artwork on death',()=>{
 const list=[{},{variant:'warden'},...Array.from({length:10},(_,i)=>createTowerBossState(i+1))];
 assert.equal(bosses.length,12);
 list.forEach((boss,i)=>{
  const e={type:'boss',boss};
  assert.equal(bossIndex(e),i);
  assert.equal(bossIndex({type:'death',kind:spriteIdentity(e)}),i);
 });
 assert.equal(bossIndex({type:'death',kind:'goblin'}),-1);
});
test('phase and charge override recovery, warnings take priority over movement',()=>{
 const e={type:'boss',moving:true,boss:{telegraph:{}},strikeLeft:.24};
 assert.equal(bossPose(e),'windup');
 e.boss.telegraph=null;assert.equal(bossPose(e),'strike');
 e.boss.charge={};assert.equal(bossPose(e),'rush');
 e.boss.transition=1;assert.equal(bossPose(e),'phase');
});
import {bearing,spriteView,gestures} from '../src/boss-art.js';
import {TOWER_STAGES} from '../src/tower.js';
test('all eight facings use a unique view and preserve locked attack direction',()=>{
 const seen=new Set();
 for(let i=0;i<8;i++){
  const dir={x:Math.cos(i*Math.PI/4),y:Math.sin(i*Math.PI/4)};
  const e={gaze:{x:-dir.x,y:-dir.y},boss:{telegraph:{dir}}};
  assert.equal(bearing(e),i);
  e.boss.telegraph=null;e.strikeLeft=.2;e.strikeDir=dir;
  assert.equal(bearing(e),i);
  assert.equal(bearing({bossView:dir}),i);
  seen.add(JSON.stringify(spriteView(i)));
 }
 assert.equal(seen.size,8);
});
test('all boss ability types have a visual gesture',()=>{
 for(const type of [...TOWER_STAGES.flatMap(s=>s.signature),'pincer','spiralwall','blades','soulbeam','volley','slam','charge','echo','fracture','nova','triple','cage','sweep','spiral'])assert.ok(gestures[type],type);
});
