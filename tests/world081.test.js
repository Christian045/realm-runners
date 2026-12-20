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
import {furnishings,breakNearby} from '../src/scenery.js';
test('Breakables stay off corridors and break once without changing collision',()=>{
 let count=0;
 for(let seed=1;seed<=25;seed++){
  const d=generateDungeon(seed),before=d.tiles.slice();
  for(const r of d.rooms)for(const o of furnishings(d,r)){
   assert.equal(d.roomAt(o.x,o.y),r);
   assert.ok(!d.isBlocked(o.x,o.y,true));
   assert.ok(Math.abs(o.x-r.cx)>=144&&Math.abs(o.y-r.cy)>=96);
   let bursts=0;const game={dungeon:d,time:1,createEffect(){bursts++}};
   breakNearby(game,o,10,()=>false);assert.equal(bursts,0);
   breakNearby(game,o,10);breakNearby(game,o,10);assert.equal(bursts,1);count++;
  }
  assert.deepEqual(d.tiles,before);
 }
 assert.ok(count>100);
});
import {framing,edgeMarkers,portalHint} from '../src/visibility.js';
import {design,arenaIndex} from '../src/realms.js';
test('Every boss maps to the correct monument and all five styles occur',()=>{
 assert.deepEqual([1,2].map(seed=>arenaIndex({dungeon:{seed}})),[0,1]);
 for(let floorDepth=1;floorDepth<=10;floorDepth++)assert.equal(arenaIndex({tower:true,floorDepth}),floorDepth+1);
 const styles=new Set();
 for(let seed=1;seed<100;seed++)for(const r of generateDungeon(seed).rooms)styles.add(design(r.sceneSeed));
 assert.equal(styles.size,5);
});
test('Phone tracks living enemies with bounded zoom and merges close arrows',()=>{
 const p={x:200,y:300},e={x:700,y:310,radius:14,hp:3};
 assert.deepEqual(framing(p,[]),{zoom:1,offset:0});
 assert.deepEqual(framing(p,[e]),{zoom:.76,offset:86});
 const marks=edgeMarkers({x:0,y:0,w:400,h:600},[e,e,{...e,hp:0,x:-500},{...e,x:300}]);
 assert.equal(marks.length,1);assert.equal(marks[0].x,381);
});
test('Portal distinguishes distance, cooldown and entry',()=>{
 assert.equal(portalHint({ready:false,arming:0}),'Abstand nehmen');
 assert.equal(portalHint({ready:true,arming:1}),'Portal lädt …');
 assert.equal(portalHint({ready:true,arming:0}),'Eintreten');
});
