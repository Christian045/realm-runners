import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {hunterPose} from '../src/hunter-motion.js';
import {rangerPose,rangerShot,paintRanger} from '../src/ranger.js';
const gear=['starter','bow','longbow','thornbow','crossbow'];
function player(row,baseId){
 const angle=Math.PI/2+row*Math.PI/4;
 return {x:80,y:112,hp:100,kind:'hunter',direction:{x:Math.cos(angle),y:Math.sin(angle)},equipment:{weapon:{baseId}}};
}
test('ranger walks on eight distinct frames and wraps in each direction',()=>{
 for(let r=0;r<8;r++){
  const p=player(r,'bow');p.moving=true;
  const frame=d=>{p.hunterWalkDistance=d;const pose=hunterPose(p);assert.equal(pose.row,r);return rangerPose(p,pose).key};
  assert.equal(new Set( Array.from({length:8},(_,i)=>frame(i*12))).size,8);
  assert.equal(frame(0),frame(96));assert.equal(frame(-1),frame(95));
 }
});
test('release uses the drawn arrowhead and preserves exact aim for every weapon and facing',()=>{
 for(const id of gear)for(let r=0;r<8;r++)for(const clip of ['attack','special']){
  const p=player(r,id),d=p.direction;
  const target={x:p.x+d.x*230+7,y:p.y+d.y*230-32};
  p.heroAction={clip,target,direction:d,elapsed:.5,duration:1};
  const m=rangerPose(p,hunterPose(p)),shot=rangerShot(p);
  assert.ok(m.armed&&m.tension>.99);
  assert.equal(shot.x,m.mount.x+Math.cos(m.angle)*m.reach);
  assert.equal(shot.y,m.mount.y+Math.sin(m.angle)*m.reach);
  assert.ok(Math.abs((target.x-shot.x)*shot.aim.y-(target.y-shot.y)*shot.aim.x)<1e-6);
  p.heroAction.elapsed=.65;
  assert.equal(rangerPose(p,hunterPose(p)).armed,false);
 }
});
test('all ranger drawings contain art, and every equipped weapon is distinct',async()=>{
 const art=await Promise.all(['ranger98','stride98'].map(n=>loadImage('assets/'+n+'.webp')));
 const ctx=createCanvas(160,144).getContext('2d');
 for(const sheet of art){
  assert.equal(sheet.width,1920);assert.equal(sheet.height,1920);
  for(let i=0;i<64;i++){
   ctx.clearRect(0,0,160,144);
   ctx.drawImage(sheet,i%8*240,Math.floor(i/8)*240,240,240,0,0,80,80);
   assert.ok(ctx.getImageData(0,0,80,80).data.filter((n,i)=>i%4===3&&n>127).length>400,i);
  }
 }
 for(let r=0;r<8;r++)for(const clip of ['idle','walk','attack','special','dash','hurt','death']){
  const samples=new Set();
  for(const id of gear){
   const p=player(r,id);p.heroAction={clip,direction:p.direction,duration:1,elapsed:.5};
   if(clip==='death'){p.hp=0;p.heroDeathElapsed=1}
   ctx.clearRect(0,0,160,144);
   paintRanger(ctx,p,hunterPose(p),0,art);
   samples.add(ctx.canvas.toBuffer('image/png').toString('base64'));
  }
  assert.equal(samples.size,5,clip+' '+r);
 }
});
