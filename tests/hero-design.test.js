import test from 'node:test';
import assert from 'node:assert/strict';
import {loadImage,createCanvas} from '@napi-rs/canvas';
import {pivots} from '../src/head-poses.js';
import {KNIGHT_PRODUCTION_COUNTS} from '../src/knight-production.js';
import {ALCHEMIST_CLIPS} from '../src/alchemist.js';
import {SUMMONER_CLIPS} from '../src/summoner.js';

test('registration covers every source cell including all eight directions',()=>{
 const eight=clips=>Object.fromEntries(clips.map(k=>[k,8]));
 const counts={warrior:KNIGHT_PRODUCTION_COUNTS,hunter:{idle:1,walk:8,attack:8},
 mage:{motion:9,action:16},summoner:eight(SUMMONER_CLIPS),alchemist:eight(ALCHEMIST_CLIPS)};
 for(const [kind,clips] of Object.entries(counts))for(const [clip,n] of Object.entries(clips)){
  const rows=pivots[kind][clip];assert.equal(rows.length,8);
  for(const row of rows){
   assert.equal(row.length,n);
   for(const [x,y] of row)assert.ok(x>14&&x<94&&y>16&&y<105,kind+' '+clip);
  }
 }
});
test('all 30 authored views contain opaque art isolated on transparent cells',async()=>{
 const atlas=await loadImage('assets/heads92.webp');
 assert.deepEqual([atlas.width,atlas.height],[684,570]);
 const g=createCanvas(684,570).getContext('2d');g.drawImage(atlas,0,0);
 const unique=new Set();
 for(let i=0;i<6;i++)for(let j=0;j<5;j++){
  const data=g.getImageData(i*114,j*114,114,114).data;
  const n=data.filter((v,k)=>k%4===3&&v>150).length;
  assert.ok(n>3000&&n<11500);unique.add(Buffer.from(data).toString('base64'));
 }
 assert.equal(unique.size,30);
});

test('all six coats have front, profile and rear art at game resolution',async()=>{
 const atlas=await loadImage('assets/coats93.webp');
 assert.deepEqual([atlas.width,atlas.height],[660,330]);
 const g=createCanvas(660,330).getContext('2d');g.drawImage(atlas,0,0);
 const unique=new Set();
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){
  const data=g.getImageData(i*110,j*110,110,110).data;
  const n=data.filter((v,k)=>k%4===3&&v>150).length;
  assert.ok(n>2000&&n<10500);unique.add(Buffer.from(data).toString('base64'));
 }
 assert.equal(unique.size,18);
});
