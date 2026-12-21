import test from 'node:test';
import assert from 'node:assert/strict';
import {loadImage,createCanvas} from '@napi-rs/canvas';
import {magePose,mageShot,getMageProduction} from '../src/mage-production.js?v=0.95.0';
import {spellPose,paintSorceress} from '../src/sorceress.js';
test('all eight new mage views and all five weapon cells load',async()=>{
 for(const file of ['mage96','foci94']){
  const img=await loadImage('assets/'+file+'.webp');
  assert.deepEqual([img.width,img.height],file==='mage96'?[1920,2400]:[1320,660]);
 }
});
test('new mage release originates on the visible focus across all directions and weapons',async()=>{
 const atlas=getMageProduction();await atlas.loading;
 const frames=await loadImage('assets/mage96.webp');
 atlas.art={atlas:frames,weapons:await loadImage('assets/foci94.webp')};
 for(const baseId of ['starter','staff','orb','grimoire','flamestaff'])for(let r=0;r<8;r++)for(const clip of ['attack','special']){
  const direction={x:-Math.sin(r*Math.PI/4),y:Math.cos(r*Math.PI/4)};
  const p={x:100,y:120,hp:100,direction,equipment:{weapon:{baseId}},heroAction:{clip,direction,elapsed:.5,duration:1}};
  const pose=magePose(p),shot=mageShot(p),g=createCanvas(200,200).getContext('2d');
  assert.equal(pose.row,r);
  assert.ok(Number.isFinite(spellPose(p,pose).angle));
  paintSorceress(g,p,pose,0,atlas.art);
  assert.ok(g.getImageData(Math.round(shot.x)-3,Math.round(shot.y)-3,7,7).data.some((v,i)=>i%4===3&&v>150),baseId+' '+r);
 }
});
test('every illustrated pose is reachable and the four focus animations differ',()=>{
 for(let row=0;row<8;row++){
  const seen=new Set(),paths=new Set();
  for(const baseId of ['staff','orb','grimoire','flamestaff']){
   const trace=[];
   for(const clip of ['idle','walk','attack','special','hurt','dash','death']){
    for(let i=0;i<20;i++){
     const progress=i/20;
     const m=spellPose({mageWalkDistance:progress*96,equipment:{weapon:{baseId}}},{row,clip,progress},progress*3);
     seen.add(m.key);
     assert.ok(Number.isFinite(m.tipY)&&Math.abs(m.tipX)<61,baseId+' '+row+' '+clip+' '+m.tipX);
     if(clip==='attack')trace.push([m.key,m.angle]);
    }
   }
   paths.add(JSON.stringify(trace));
  }
  assert.equal(paths.size,4);assert.equal(seen.size,10);
 }
});
