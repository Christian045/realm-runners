import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon,ROOM_W,ROOM_H} from '../src/dungeon.js';
import {geometry,biomeIndex} from '../src/world-art.js';
test('All painted floors, props and wall columns follow the actual map',()=>{
 const shapes=new Set();
 for(let seed=1;seed<=100;seed++){
  const d=generateDungeon(seed),before=d.tiles.slice();
  for(const r of d.rooms){
   const {floor,cover,walls}=geometry(d,r);
   const at=(x,y)=>d.tileAt(r.gx*ROOM_W+x,r.gy*ROOM_H+y);
   shapes.add(r.shape);
   for(const [x,y] of floor)assert.equal(at(x,y),0);
   for(const [x,y] of cover)assert.equal(at(x,y),2);
   for(const [x,y,h] of walls)for(let i=1;i<=h;i++)assert.equal(at(x,y-i),1);
  }
  assert.deepEqual(d.tiles,before);
 }
 assert.equal(shapes.size,11);
});
test('Tower rooms retain the correct biome even on boss and shop floors',()=>{
 for(const [i,biome] of ['crypt','fungal','flooded'].entries()){
  const d=generateDungeon(333,{tower:true,biome,floor:3});
  for(const room of d.rooms)assert.equal(biomeIndex(room),i);
 }
});
