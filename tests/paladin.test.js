import test from 'node:test';
import assert from 'node:assert/strict';
import {knightPose,beginKnightAction,advanceKnightAction,KNIGHT_CLIPS} from '../src/knight-animation.js?v=0.75.1';
import {paladinPose,paladinImpact,loadPaladin} from '../src/paladin.js';
import {readFileSync} from 'node:fs';
const ids=['starter','axe','sword','duelist','greatsword'];
const direction=r=>({x:-Math.sin(r*Math.PI/4),y:Math.cos(r*Math.PI/4)});
test('Crusader sprite atlas and all 120 combo contacts',async()=>{
 globalThis.Image=class{
  async decode(){
   const data=readFileSync(new URL(this.src));
   assert.equal(data.toString('ascii',12,16),'VP8X');
   this.width=data.readUIntLE(24,3)+1;this.height=data.readUIntLE(27,3)+1;
  }
 };
 try{await loadPaladin()}finally{delete globalThis.Image}
 for(let r=0;r<8;r++)for(const id of ids)for(const clip of ['attack1','attack2','attack3']){
  const p={x:100,y:120,hp:100,direction:direction(r),equipment:{weapon:{baseId:id}}};
  beginKnightAction(p,clip,.4);
  let count=0;
  advanceKnightAction(p,.5,a=>{
   count++;
   const m=paladinPose(p,knightPose(p));
   assert.equal(m.id,id);assert.equal(m.key,5);assert.equal(m.row,r);
   assert.deepEqual(paladinImpact(p,a),m.tip);
   assert.ok(Math.abs(Math.cos(m.angle)-p.direction.x)<1e-8);
   assert.ok(Math.abs(Math.sin(m.angle)-p.direction.y)<1e-8);
  });
  assert.equal(count,1);
 }
});
test('Every weapon has a distinct tip across clips and octants',()=>{
 for(const clip in KNIGHT_CLIPS)for(let r=0;r<8;r++)for(let f=0;f<32;f++){
  const tips=new Set();
  for(const id of ids){
   const m=paladinPose({x:0,y:0,equipment:{weapon:{baseId:id}}},{clip,direction:direction(r),progress:f/32,frame:f%8});
   assert.ok(Number.isFinite(m.tip.x+m.tip.y));
   assert.ok(m.key>=0&&m.key<12&&m.col>=0&&m.col<5);
   tips.add(JSON.stringify(m.tip));
  }
  assert.equal(tips.size,5);
 }
});
