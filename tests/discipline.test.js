import test from 'node:test';
import assert from 'node:assert/strict';
import {trees,cast,technique,practice,rank,weapons,weaponHit,tickSkills,blank,validateBuild} from '../src/discipline.js';
import {roster,restoreGear} from '../src/characters.js';
import {Game} from '../src/game.js';
import {CLASSES} from '../src/data.js';
function setup(k){
 const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
 const book=roster(storage);book.create('Hero',k);book.town('visit');
 const snap=book.state;snap.heroes[0].xp=800;book.restore(JSON.stringify(snap));
 return {book,storage};
}
for(const k of Object.keys(CLASSES)){
 for(let i=0;i<3;i++)test(k+' / '+trees[k][i][0]+' with all runes',()=>{
  const {book,storage}=setup(k);
  for(const rune of [0,1,2,3]){
   const b=blank();b.path=i;b.depth[i]=4;b.runes[i]=rune;b.color=5;b.seal=2;
   book.customize(b);
   const h=roster(storage).active;
   assert.deepEqual(h.build,b);
   const progress=h.progress;progress.restore=p=>restoreGear(p,h);
   const g=new Game(progress,{});g.start(k,77);
   const p=g.player,r=g.dungeon.rooms.find(v=>v.type==='combat');
   Object.assign(p,{x:r.cx,y:r.cy});g.entrance(r);
   if(g.servant)Object.assign(g.servant,{x:p.x,y:p.y});
   const e=g.enemies[0];Object.assign(e,{x:p.x+20,y:p.y,hp:5000,maxHp:5000});
   g.enemies=[e];assert.equal(technique(p).id,k+i);
   assert.ok(cast(g));assert.equal(cast(g),false);
   assert.equal(p.skillWait,rune===3?2.5:5);
   assert.equal(p.charge,p.chargeMax-(rune===1?60:40));
   if(rune===1)assert.ok(p.impulses.length);
   for(let j=0;j<120;j++)tickSkills(g,1/60);
   assert.ok(e.hp<5000&&e.hp>0);assert.equal(p.impulses.length,0);
   if(rune===2)assert.ok(e.slow>0);
   p.skillWait=0;p.charge=0;assert.equal(cast(g),false);
   p.charge=100;g.mode='paused';assert.equal(cast(g),false);
  }
 });
 test(k+' weapon progression and separate saves',()=>{
  const {book,storage}=setup(k),h=book.active;
  const g=new Game(h.progress,{});g.start(k,3);restoreGear(g.player,h);
  const p=g.player;
  for(const w of weapons(k)){
   p.equipment.weapon={baseId:w.id};
   for(let j=0;j<110;j++)practice(p);
   assert.equal(rank(p.practice[w.id]),3);
   for(let j=0;j<4;j++)assert.equal(weaponHit(p,100),105);
   assert.equal(weaponHit(p,100),155);
  }
  p.equipment.weapon=h.bag[0];book.save(h.progress,p);
  assert.deepEqual(roster(storage).active.practice,p.practice);
  book.create('Other',k);assert.deepEqual(book.active.practice,{});
 });
}
test('legacy migration, overspending and invalid rune rejection',()=>{
 const {book}=setup('mage'),s=book.state;
 delete s.heroes[0].build;delete s.heroes[0].practice;book.restore(JSON.stringify(s));
 assert.deepEqual(book.active.build,blank());
 for(const patch of [{depth:[4,4,0]},{depth:[4,3,3]},{runes:[0,0,9]},{path:2,depth:[1,0,0]},{color:999}]){
  assert.throws(()=>book.customize({...blank(),...patch}));
 }
 const h=book.active;h.practice.sword=10;assert.throws(()=>validateBuild(h));
});
