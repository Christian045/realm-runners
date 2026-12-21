import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {gearFrame} from '../src/held-gear.js';
import {ITEM_BASES} from '../src/loot.js';
import {blades} from '../src/blade-poses.js';
import {KNIGHT_PRODUCTION_COUNTS} from '../src/knight-production.js';
import {paintFlask,paintFlight} from '../src/alchemist-flask.js';

const designs=kind=>ITEM_BASES.filter(i=>i.slot==='weapon'&&i.classes.includes(kind));
test('blade registration covers the exact production sheets and all facings',()=>{
 for(const [clip,count] of Object.entries(KNIGHT_PRODUCTION_COUNTS)){
  assert.equal(blades[clip].length,8);
  for(const row of blades[clip]){
   assert.equal(row.length,count);
   for(const coords of row)if(coords){
    assert.equal(coords.length,4);assert.ok(coords.every(x=>Number.isFinite(x)&&x>=0&&x<128));
    assert.ok(Math.hypot(coords[0]-coords[2],coords[1]-coords[3])>=8);
   }
  }
 }
});
test('equipping replaces the visible pose, switching invalidates the cache, removal restores the source',async t=>{
 globalThis.document={createElement:()=>createCanvas(1,1)};
 t.after(()=>delete globalThis.document);
 for(const [kind,path,clip,size] of [
  ['warrior','knight/crusader-075/idle','idle',128],
  ['hunter','heroes/hunter/identity-attack-0735/attack','attack',96],
  ['mage','heroes/mage/locomotion-067/locomotion','motion',96],
  ['summoner','heroes/summoner/grimoire/idle','idle',96]
 ]){
  const img=await loadImage('assets/'+path+'.png'),p={kind,equipment:{}};
  for(let row=0;row<8;row++){
   const poses=new Set(),draw=()=>gearFrame(img,p,clip,0,row*size,size);
   assert.equal(draw(),null);
   for(const i of designs(kind)){
    p.equipment.weapon={baseId:i.id};
    const cell=draw();assert.equal(cell,draw());poses.add(cell.toDataURL());
   }
   assert.equal(poses.size,designs(kind).length);
   p.equipment.weapon=null;assert.equal(draw(),null);
  }
 }
});
test('flask design stays the same on release for all recipes',t=>{
 globalThis.document={createElement:()=>createCanvas(1,1)};
 t.after(()=>delete globalThis.document);
 for(const recipe of ['burn','poison','frost'])for(const large of [true,false]){
  const images=new Set();
  for(const {id} of designs('alchemist')){
   const hand=createCanvas(40,40),air=createCanvas(40,40);
   paintFlask(hand.getContext('2d'),20,20,recipe,large,0,id);
   paintFlight(air.getContext('2d'),{x:20,y:29,arcHeight:0,flight:1,flightTotal:1,targetX:100,targetY:100,alchemy:recipe,large,weaponId:id});
   const center=c=>c.getContext('2d').getImageData(13,10,14,16).data;
   assert.deepEqual(center(hand),center(air));images.add(hand.toDataURL());
  }
  assert.equal(images.size,2);
 }
});
