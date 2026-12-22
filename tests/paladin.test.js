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
   assert.ok(m.key>=0&&m.key<24&&m.row>=0&&m.row<8);
   tips.add(JSON.stringify(m.tip));
  }
  assert.equal(tips.size,5);
 }
});

import layout from '../tools/crusader-art.cjs';
test('All 192 shield and arm drawings stay inside the sprite cell',()=>{
 const {pins,shoulders}=layout;
 const poses=new Set();
 for(let r=0;r<8;r++){
  assert.equal(pins[r].length,24);
  assert.equal(shoulders[r].length,24);
  poses.add(pins[r][0].join(','));
  for(let k=0;k<24;k++){
   const [x,y]=pins[r][k],[sx,sy]=shoulders[r][k];
   assert.ok(x>=15&&x<=85&&y>=16&&y<=(k===10?90:84));
   assert.ok(Math.hypot(sx-x,sy-y)<32);
  }
 }
 assert.equal(poses.size,8);
});
test('Five weapons use the same integrated shield and arm for each animation frame',()=>{
 for(const clip in KNIGHT_CLIPS)for(let r=0;r<8;r++)for(let f=0;f<32;f++){
  const pose={clip,direction:direction(r),frame:Math.floor(f/4),progress:f/32};
  for(const id of ids){
   const p={x:0,y:0,equipment:{weapon:{baseId:id}}};
   const m=paladinPose(p,pose),[x,y]=layout.pins[m.row][m.key];
   assert.ok(Number.isFinite(x+y+m.grip.x+m.grip.y));
   assert.ok(Math.hypot((x-50)*.8-m.grip.x,(y-97)*.8+m.lift-m.grip.y)>12,clip+' '+r+' '+m.key);
  }
 }
});
test('Each direction uses the entire 24-pose atlas including the alternate stride',()=>{
 for(let r=0;r<8;r++){
  const keys=new Set(),walk=new Set();
  for(const clip in KNIGHT_CLIPS)for(let f=0;f<80;f++){
   const m=paladinPose({x:0,y:0},{clip,frame:f%8,direction:direction(r),progress:f/80});
   if(m.row===r)keys.add(m.key);
   if(clip==='walk')walk.add(m.key);
  }
  assert.equal(walk.size,8);assert.equal(keys.size,24);
 }
});
import {turnPose} from '../src/paladin.js';
test('Facing crosses adjacent octants and yields immediately on a combat event',()=>{
 for(let r=0;r<8;r++){
  const p={};
  const face=(k,t,clip='walk')=>paladinPose({x:0,y:0},turnPose(p,{clip,direction:direction(k),frame:0,progress:0},t)).row;
  assert.equal(face(r,0),r);
  const a=face(r+4,.016);
  assert.ok([1,7].includes((a-r+8)%8));
  assert.equal(face(r+4,.021),a);
  assert.equal(face(r+4,.115),(r+4)%8);
  assert.equal(face(r,.12,'attack3'),r);
 }
});
test('Every weapon traverses all eight extra drawings in each view over the combo',()=>{
 for(const id of ids)for(let r=0;r<8;r++){
  const extra=new Set();
  for(const clip of ['attack1','attack2','attack3']){
   const p={x:0,y:0,equipment:{weapon:{baseId:id}}};
   for(let f=0;f<=120;f++){
    const m=paladinPose(p,{clip,direction:direction(r),progress:f/120});
    if(m.key>=16)extra.add(m.key);
   }
  }
  assert.equal(extra.size,8);
 }
});
test('Retracting blades clear the front visor with every weapon',()=>{
 for(const id of ids)for(const clip of ['attack1','attack2','attack3'])for(const r of [0,1]){
  const p={x:0,y:0,equipment:{weapon:{baseId:id}}};
  for(let f=0;f<=100;f++){
   const m=paladinPose(p,{clip,direction:direction(r),frame:0,progress:f/100});
   if(m.key===21)assert.ok(Math.cos(m.angle)<=0||Math.sin(m.angle)>0);
  }
 }
});
test('Combo grip travels continuously and clears the shield through each transfer',()=>{
 for(const id of ids)for(let r=0;r<8;r++)for(const clip of ['attack1','attack2','attack3']){
  const p={x:0,y:0,equipment:{weapon:{baseId:id}}};
  let previous,total=0;
  for(let f=0;f<=240;f++){
   const m=paladinPose(p,{clip,direction:direction(r),progress:f/240});
   const [x,y]=layout.pins[r][m.key];
   assert.ok(Math.hypot((x-50)*.8-m.grip.x,(y-97)*.8+m.lift-m.grip.y)>12);
   if(previous){
    assert.ok(Math.hypot(m.grip.x-previous.grip.x,m.grip.y-previous.grip.y)<3.1);
    const delta=m.angle-previous.angle;
    total+=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)));
   }
   previous=m;
  }
  assert.ok(total<Math.PI*2.2,id+' '+r+' '+clip+' '+total);
 }
});
test('Recovery starts on the last glove position of the strike',()=>{
 for(const id of ids)for(let r=0;r<8;r++){
  const p={x:0,y:0,equipment:{weapon:{baseId:id}}};
  const first=paladinPose(p,{clip:'recovery',direction:direction(r),progress:0});
  for(const clip of ['attack1','attack2','attack3']){
   const end=paladinPose(p,{clip,direction:direction(r),progress:1});
   assert.ok(Math.hypot(end.tip.x-first.tip.x,end.tip.y-first.tip.y)<1e-6);
  }
 }
});
