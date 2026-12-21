import test from 'node:test';
import assert from 'node:assert/strict';
import {loadImage,createCanvas} from '@napi-rs/canvas';
import {magePose,mageShot,getMageProduction} from '../src/mage-production.js?v=0.94.1';
import {spellPose,paintSorceress} from '../src/sorceress.js';
test('all eight new mage views and all five weapon cells load',async()=>{
 for(const file of ['mage94','foci94']){
  const img=await loadImage('assets/'+file+'.webp');
  assert.deepEqual([img.width,img.height],[1320,660]);
 }
});
test('new mage release originates on the visible focus across all directions and weapons',async()=>{
 const atlas=getMageProduction();await atlas.loading;
 const blank=createCanvas(330,330);
 atlas.art={views:Array(8).fill({body:blank,sleeve:blank}),weapons:await loadImage('assets/foci94.webp')};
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
