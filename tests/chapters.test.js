import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {roster,restoreGear} from '../src/characters.js';
import {CLASSES} from '../src/data.js';
import {regions} from '../src/campaign.js';
import {daylight,residents} from '../src/living.js';
import {free} from '../src/quarter.js';
import {objective} from '../src/chapters.js';

test('day, night and resident routes',()=>{
 assert.equal(daylight(120000).dark,0);assert.equal(daylight(480000).dark,1);
 for(const area of [0,1])for(let n=0;n<120;n++){
  const folk=residents({jobs:Array(12).fill(null),smith:true},area,n);
  assert.equal(folk.length,9);assert.ok(folk.every(p=>free(p.x,p.y,area)&&p.ask&&p.say));
 }
});
for(const [idx,k] of Object.keys(CLASSES).entries())test(k+' · 18 chapters, early boss, meals, checkpoint reload',()=>{
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
 let book=roster(storage);book.create('Scout',k);book.town('visit');
 const progress=book.active.progress;
 progress.persist=(player,reward)=>book.save(progress,player,reward);
 progress.restore=p=>restoreGear(p,book.active);
 const g=new Game(progress,{movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false});
 assert.throws(()=>book.town('meal'));
 for(const {id:region} of regions)for(let step=0;step<3;step++){
  const n=3*region+step;
  assert.throws(()=>book.town('depart',{region,step:step+1}));
  if(n===1){book.town('meal');assert.throws(()=>book.town('meal'))}
  const meal=book.state.town.meal;
  book.town('depart',{region,step});const t=book.state.town;progress.gold=t.gold;
  assert.equal(t.meal,false);
  g.start(k,9141+idx*121+n,t.expedition,region,[],null,{step,meal});
  assert.equal(g.dungeon.rooms.length,g.journey.size);
  assert.equal(g.dungeon.rooms.some(r=>r.type==='boss'),step===2);
  const rooms=g.dungeon.rooms.filter(r=>r.type==='combat');
  if(step)rooms.unshift(g.dungeon.rooms.find(r=>r.type===(step===1?'elite':'boss')));
  for(const room of rooms){
   Object.assign(g.player,{x:room.cx,y:room.cy});g.entrance(room);
   for(let j=0;j<1200&&!room.cleared;j++){
    for(const enemy of [...g.enemies])if(enemy.hp>0)g.hitEnemy(enemy,80,{x:1,y:0});
    g.update(1/60);
    if(g.mode==='upgrade')g.selectUpgrade(g.upgradeChoices[0].id);
   }
   assert.ok(room.cleared);
   if(room.type==='boss'){
    assert.ok(!g.exitPortal);assert.ok(g.loot.some(d=>d.item?.slot===g.journey.target)||g.player.inventory.some(d=>d.slot===g.journey.target));
   }
   if(g.exitPortal)break;
  }
  assert.ok(objective(g).done);assert.ok(g.exitPortal);
  assert.equal(book.state.town.atlas.progress,region);
  assert.equal(book.state.town.atlas.step,step);
  const {x,y}=g.exitPortal;
  Object.assign(g.player,{x:x+105,y});for(let j=0;j<95;j++)g.update(1/60);
  Object.assign(g.player,{x,y});g.update(1/60);assert.equal(g.mode,'victory');
  const saved=book.state.town;g.saveStatistics();assert.deepEqual(saved,book.state.town);
  book=roster(storage);const a=book.state.town.atlas;
  assert.equal(a.progress*3+a.step,n+1);assert.equal(book.state.town.wins,n+1);
  assert.equal(progress.bossKills,a.progress);
  if(!n){book.town('build');book.town('sharpen',book.active.bag[0].id)}
  if(step===2)assert.equal(a.stock[region],5);
 }
 assert.ok(book.state.town.gold<1800);
});
