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
   assert.ok(m.key>=0&&m.key<16&&m.row>=0&&m.row<8);
   tips.add(JSON.stringify(m.tip));
  }
  assert.equal(tips.size,5);
 }
});

import {shieldPose} from '../src/paladin.js';
test('Shield has eight different projections and stays on the left arm at rest',()=>{
 const views=new Set();
 for(let r=0;r<8;r++){
  const p={x:100,y:100};
  const pose={direction:direction(r),clip:'idle',frame:0,progress:0};
  const m=paladinPose(p,pose),s=shieldPose(m,pose,p);
  views.add([s.rx,s.rim,s.tilt,s.inside].join(','));
  if(r===0||r===4)assert.ok((s.cx-m.grip.x)*(r===0?1:-1)>20);
  if(r===2||r===6)assert.ok(!s.behind&&s.rx>=7&&Math.abs(s.rim)>=3);
 }
 assert.equal(views.size,8);
});
test('Shield and forearm stay attached across ten clips, five weapons and eight directions',()=>{
 for(const clip in KNIGHT_CLIPS)for(let r=0;r<8;r++)for(const id of ids)for(let f=0;f<32;f++){
  const p={x:0,y:0,equipment:{weapon:{baseId:id}}};
  const pose={clip,direction:direction(r),frame:Math.floor(f/4),progress:f/32};
  const m=paladinPose(p,pose),g=shieldPose(m,pose,p);
  assert.ok(Math.abs(g.cx)<35&&g.cy<0&&g.cy>-45&&g.ry>5);
  assert.ok(Number.isFinite(g.tilt));
  assert.ok(Math.hypot(g.elbowX-g.cx+g.rim,g.elbowY-g.cy-1)<42);
 }
});
test('Each direction uses the entire sixteen-pose atlas including the alternate stride',()=>{
 for(let r=0;r<8;r++){
  const keys=new Set(),walk=new Set();
  for(const clip in KNIGHT_CLIPS)for(let f=0;f<80;f++){
   const m=paladinPose({x:0,y:0},{clip,frame:f%8,direction:direction(r),progress:f/80});
   if(m.row===r)keys.add(m.key);
   if(clip==='walk')walk.add(m.key);
  }
  assert.equal(walk.size,8);assert.equal(keys.size,16);
 }
});
