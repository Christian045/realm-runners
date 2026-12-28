import test from 'node:test';
import assert from 'node:assert/strict';
import {generateDungeon} from '../src/dungeon.js';
import {Game} from '../src/game.js';
import {roster,restoreGear} from '../src/characters.js';
import {CLASSES,TILE} from '../src/data.js';
import {regions,prepareRegion,pattern,applyPlans} from '../src/campaign.js';
import {award,normalizeTown} from '../src/settlement.js';

for(const r of regions)test(r.name+' · walkable routes and warning patterns',()=>{
 for(let j=1;j<=120;j++){
  const d=generateDungeon(j+1000*r.id,{forest:true});prepareRegion(d,r);
  const index=(x,y)=>Math.floor(y/TILE)*d.width+Math.floor(x/TILE);
  const queue=[index(d.start.x,d.start.y)],seen=new Set(queue);
  for(const a of queue)for(const b of [a-1,a+1,a-d.width,a+d.width]){
   if(seen.has(b))continue;
   const x=(b%d.width+.5)*TILE,y=(Math.floor(b/d.width)+.5)*TILE;
   if(d.canMove(x,y,14)){seen.add(b);queue.push(b)}
  }
  const boss=d.rooms[d.bossId];
  assert.equal(boss.rescue,r.npc);assert.equal(d.rooms.filter(x=>x.quest).length,1);
  for(const room of d.rooms)assert.ok(seen.has(index(room.cx,room.cy)),r.name+' '+j+' '+room.type);
  assert.ok(d.canMove(boss.cx,boss.cy,44,true));
  assert.ok(d.canMove(boss.cx+105,boss.cy,14));
  const game={dungeon:d,region:r,player:{x:boss.cx,y:boss.cy},hazards:[],createEffect(){}};
  pattern(game,{boss:{}},2.4);assert.ok(game.hazards.length>=3);
  assert.ok(game.hazards.every(h=>h.time>1));
  assert.ok([0,1,2,3,4,5,6,7].filter(i=>{
   const x=boss.cx+140*Math.cos(i*Math.PI/4),y=boss.cy+140*Math.sin(i*Math.PI/4);
   return d.canMove(x,y,14,true)&&game.hazards.every(h=>Math.hypot(x-h.x,y-h.y)>h.radius+14);
  }).length>=2);
 }
});
for(const k of Object.keys(CLASSES))test(k+' · all six rescues, return portals and reload',()=>{
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
 let book=roster(storage);book.create('Scout',k);book.town('visit');
 const progress=book.active.progress;
 progress.persist=(player,reward)=>book.save(progress,player,reward);
 progress.restore=p=>restoreGear(p,book.active);
 const g=new Game(progress,{movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false});
 for(const r of regions){
  assert.throws(()=>book.town('depart',r.id+1));
  book.town('depart',r.id);const t=book.state.town;progress.gold=t.gold;
  g.start(k,903+r.id,t.expedition,r.id,t.atlas.built);
  const b=g.dungeon.rooms[g.dungeon.bossId];
  for(const room of [g.dungeon.rooms.find(v=>v.quest),b]){
   Object.assign(g.player,{x:room.cx,y:room.cy});g.entrance(room);
   if(room===b)assert.equal(g.getActiveBoss().boss.name,r.boss);
   for(let j=0;j<1200&&!room.cleared;j++){
    for(const enemy of [...g.enemies])if(enemy.hp>0)g.hitEnemy(enemy,80,{x:1,y:0});
    g.update(1/60);
   }
   assert.ok(room.cleared);
  }
  assert.ok(g.exitPortal);const saved=book.state.town;
  g.saveStatistics();assert.deepEqual(book.state.town,saved);
  g.player.x=b.cx+105;for(let j=0;j<90;j++)g.update(1/60);
  g.player.x=b.cx;g.update(1/60);assert.equal(g.mode,'victory');
  book=roster(storage);const a=book.state.town.atlas;
  assert.equal(a.progress,r.id+1);assert.equal(a.stock[r.id],3);assert.ok(a.quests.includes(r.id));
  if(r.id<2){book.town('plan',r.id);assert.throws(()=>book.town('plan',r.id))}
  else assert.throws(()=>book.town('plan',r.id));
 }
});
test('migration and regional recipes',()=>{
 const t={stage:1,smith:true};normalizeTown(t);assert.equal(t.atlas.progress,1);
 const before=structuredClone(t);award(t,{id:5,rooms:7,boss:true});assert.deepEqual(t,before);
 const p={hp:1,maxHp:1,speed:1,damage:1,guard:0,crit:0,leech:0};
 applyPlans(p,[0,1,2,3,4,5]);assert.deepEqual(p,{hp:9,maxHp:9,speed:9,damage:3,guard:.03,crit:.04,leech:.01});
});
