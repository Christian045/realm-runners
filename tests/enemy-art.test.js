import test from 'node:test';
import assert from 'node:assert/strict';
import {direction,pose,roster} from '../src/enemy-art.js';
import {ENEMY_DATA} from '../src/data.js';
test('every non-boss enemy has a row in the atlas',()=>{
 assert.deepEqual([...roster].sort(),Object.keys(ENEMY_DATA).filter(k=>k!=='boss').sort());
});
test('attack direction survives the transition from warning to impact',()=>{
 for(let i=0;i<8;i++){
  const aim={x:Math.cos(i*Math.PI/4),y:Math.sin(i*Math.PI/4)};
  for(const key of ['lockedAim','strikeAim','lastFacing'])assert.equal(direction({[key]:aim}),i);
 }
});
test('enemy animation follows movement, attack and death timers',()=>{
 for(const [e,state] of [[{moving:true,stride:12},'walk'],[{windup:.1,windupMax:.3},'prepare'],[{attackTimer:.24},'strike'],[{flash:.18},'hurt'],[{kind:'slime',life:.1,maxLife:.3},'death'],[{special:{kind:'burrow',time:.2}},'dig'],[{special:{kind:'teleport',time:.1}},'fade']]){
  const [name,index]=pose(e,0);assert.equal(name,state);assert.ok(index>=0&&index<=7);
 }
});
