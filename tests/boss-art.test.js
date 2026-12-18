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
