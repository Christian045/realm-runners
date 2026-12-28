import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {CLASSES} from '../src/data.js';
import {roster,restoreGear} from '../src/characters.js';
import {payout,validate,tune} from '../src/endgame.js';
const request={rank:1,goal:0,region:0,reward:0,mods:[]};
function setup(kind,open=true){
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const b=roster(storage);b.create('Scout',kind);b.town('visit');
 const s=b.state;
 delete s.town.rifts;
 if(open){s.town.atlas.progress=6;s.town.smith=true}
 Object.assign(s.heroes[0].progress,{towerBest:8,deepestFloor:42,towerStageRecords:{3:54}});
 b.restore(JSON.stringify(s));return {b,storage};
}
test('campaign gate, legacy records, impossible contracts',()=>{
 const {b}=setup('mage',false),before=b.state;
 assert.throws(()=>b.town('rift',request));assert.deepEqual(before,b.state);
 for(const patch of [{rank:0},{rank:13},{region:6},{goal:4},{mods:[0,1]},{mods:[2,3]},{mods:[0,2]},{mods:[3,3]},{mods:[4]},{reward:2}])
  assert.throws(()=>validate({...request,...patch}));
 const e={maxHp:100,damage:100,speed:100,elite:true};
 tune({...request,rank:5,mods:[1,3]},e);
 assert.equal(e.hp,173);assert.equal(Math.round(e.speed),112);assert.equal(Math.round(e.damage),110);
});
for(const k of Object.keys(CLASSES))test(k+' · 12 ranks, four goals, six regions',()=>{
 const {b,storage}=setup(k);
 const p=b.active.progress;
 p.restore=player=>restoreGear(player,b.active);
 p.persist=(player,event)=>b.save(p,player,event);
 const g=new Game(p,{movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false});
 for(let j=0;j<12;j++){
  const q={rank:j+1,region:j%6,goal:j%4,reward:j%2,mods:[[],[0,3],[1,2],[3]][j%4]};
  assert.throws(()=>b.town('rift',{...q,rank:j+2}));
  b.town('rift',q);const t=b.state.town,prize=payout(q,t.rifts.works);
  g.start(k,800+j,t.expedition,q.region,[],q);
  const rooms=g.dungeon.rooms.filter(v=>v.type===['boss','elite','combat','elite'][q.goal]);
  for(const room of rooms){
   if(g.exitPortal)break;
   Object.assign(g.player,{x:room.cx,y:room.cy});g.entrance(room);
   for(let i=0;i<1800&&!room.cleared;i++){
    for(const e of [...g.enemies])if(e.hp>0)g.hitEnemy(e,100,{x:1,y:0});
    g.update(1/60);
    if(g.mode==='upgrade')g.selectUpgrade(g.upgradeChoices[0].id);
   }
   assert.ok(room.cleared);
  }
  assert.ok(g.exitPortal);assert.equal(g.rift.count,g.rift.need);
  assert.equal(b.state.town.rifts.wins,j);
  const {x,y}=g.exitPortal;
  Object.assign(g.player,{x:x+105,y});for(let i=0;i<95;i++)g.update(1/60);
  Object.assign(g.player,{x,y});g.update(1/60);assert.equal(g.mode,'victory');
  const after=b.state.town;g.saveStatistics();assert.deepEqual(after,b.state.town);
  assert.deepEqual(roster(storage).state.town.rifts,after.rifts);
  assert.equal(after.rifts.rank,Math.min(12,j+2));
  assert.equal(after.rifts.fame-t.rifts.fame,prize.fame);
  assert.equal(after.iron-t.iron,prize.iron);
  assert.equal(after.atlas.stock[q.region]-t.atlas.stock[q.region],prize.stock);
  assert.ok(after.rifts.log[0].drops>=prize.bonus);
  console.log('RIFT',k,j+1,q.region,q.goal,prize.fame,g.rift.drops,g.rift.legendary);
  if(j===4){b.town('monument',0);assert.throws(()=>b.town('monument',0))}
 }
 assert.deepEqual(b.state.town.rifts.goals,[3,3,3,3]);
 const saved=b.active.progress;
 assert.equal(saved.towerBest,8);assert.equal(saved.deepestFloor,42);assert.equal(saved.towerStageRecords[3],54);
 b.town('rift',{...request,goal:3});const before=b.state.town;
 g.start(k,44,before.expedition,0,[],before.rifts.pending);g.finish(false);
 const after=b.state.town;
 assert.deepEqual(after.levels,before.levels);assert.deepEqual(after.rifts.works,before.rifts.works);
 assert.equal(after.rifts.fame,before.rifts.fame);assert.equal(after.rifts.log[0].win,false);
});
