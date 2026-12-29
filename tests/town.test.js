import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {CLASSES} from '../src/data.js';
import {generateDungeon} from '../src/dungeon.js';
import {roster,restoreGear} from '../src/characters.js';
import {sites,walkable} from '../src/settlement.js';
import {route} from '../src/town.js';

test('forest paths and town exits',()=>{
 for(let seed=1;seed<=150;seed++){
  const d=generateDungeon(seed,{forest:true});
  assert.equal(d.rooms.length,8);
  const seen=new Set([0]);for(const i of seen)for(const j of d.rooms[i].links)seen.add(j);
  assert.equal(seen.size,8);assert.ok(seen.has(d.bossId));assert.ok(d.rooms.every(r=>r.biome==='fungal'));
 }
 for(const s of sites)for(const end of sites){
  const p={x:s.x,y:s.y+34},path=route(p,end.x,end.y+34);
  assert.ok(path.every(n=>walkable(n.x,n.y)));const last=path.at(-1)||p;
  assert.ok(Math.hypot(last.x-end.x,last.y-end.y)<76);
 }
});
for(const k of Object.keys(CLASSES))test(k+' · rescue, craft, reload, defeat, second expedition',()=>{
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
 let book=roster(storage);book.create('Hero',k);book.town('visit');book.town('visit');
 assert.equal(book.active.bag.length,1);assert.throws(()=>book.town('build'));
 const progress=book.active.progress;
 progress.persist=(player,reward)=>book.save(progress,player,reward);
 progress.restore=p=>restoreGear(p,book.active);
 const input={movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false};
 const g=new Game(progress,input);
 function start(){
  book.town('depart');progress.gold=book.state.town.gold;
  g.start(k,903,book.state.town.expedition);
 }
 start();const base=g.player.damage;
 const boss=g.dungeon.rooms[g.dungeon.bossId];
 Object.assign(g.player,{x:boss.cx,y:boss.cy});g.entrance(boss);
 assert.equal(g.enemies[0].type,'boss');
 for(let i=0;i<600&&!g.exitPortal;i++){
  for(const enemy of [...g.enemies])if(enemy.hp>0)g.hitEnemy(enemy,80,{x:1,y:0});
  g.update(1/60);
 }
 assert.ok(g.exitPortal);const resources=book.state.town;
 assert.ok(resources.smith);g.saveStatistics();assert.deepEqual(book.state.town,resources);
 g.player.x=boss.cx+105;
 for(let i=0;i<90;i++)g.update(1/60);
 g.player.x=boss.cx;g.update(1/60);assert.equal(g.mode,'victory');
 book.town('build');assert.throws(()=>book.town('build'));
 book.town('sharpen',book.active.equipped.weapon);
 book=roster(storage);assert.equal(book.state.town.forge,true);
 start();assert.equal(g.player.damage,base+2);
 g.finish(false);book=roster(storage);assert.equal(book.active.bag[0].quality,1);
 const before=book.state;assert.throws(()=>book.town('sharpen','bad'));assert.deepEqual(book.state,before);
 book.create('Other','mage');assert.equal(book.state.town.forge,true);assert.equal(book.active.bag.length,0);
});

import {places,gates,free} from '../src/quarter.js';
test('doors connect within each district and interiors have reachable exits',()=>{
 for(const [area,group] of places.entries()){
  const targets=[...group.map(s=>({x:s.x,y:s.y+34}))];if(gates[area])targets.push(gates[area]);
  for(const start of targets)for(const end of targets){
   const path=route(start,end.x,end.y,area),last=path.at(-1)||start;
   assert.ok(free(start.x,start.y,area));
   assert.ok(path.every(n=>free(n.x,n.y,area)));
   assert.ok(Math.hypot(last.x-end.x,last.y-end.y)<7);
  }
 }
});

import {townViewport,cityScale} from '../src/town.js';
import {siteTitle,tradeKey,outside} from '../src/quarter.js';
test('town changes world scale without stretching indoor views or losing pointer accuracy',()=>{
 assert.equal(cityScale,1.5);
 for(const [width,height] of [[390,720],[1280,604],[1920,953],[844,277]])for(const indoors of [false,true]){
  const v=townViewport(width,height,indoors);
  assert.equal(v.scale,indoors?1:1.5);
  assert.ok(Math.abs(v.w/v.h-width/height)<.02);
  for(const [extent,buffer] of [[v.w,v.pixelsX],[v.h,v.pixelsY]])
   assert.ok(Math.abs(extent-buffer/v.scale)<.5);
 }
});
test('construction labels track the saved site, level and forge unlock independently',()=>{
 const t={levels:{wood:0,stone:0,iron:0,forge:0},forge:false};
 for(const site of outside.filter(v=>tradeKey[v.id])){
  const k=tradeKey[site.id];
  assert.match(siteTitle(t,site),/Bauplatz/);
  for(let n=1;n<=6;n++){
   t.levels[k]=n;
   assert.equal(siteTitle(t,site),site.name+' · St. '+n);
  }
 }
 const smith=outside.find(v=>v.id==='forge');
 assert.equal(siteTitle(t,smith),'Schmiede bauen');t.forge=true;
 assert.equal(siteTitle(t,smith),'Schmiede');
});
