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
 for(const hour of [3,9,20])for(let n=0;n<40;n++){
  const all=[];
  for(const area of [0,1,2,3,4,5,6]){
   const folk=residents({jobs:Array.from({length:12},(_,i)=>['wood','stone','iron',null][i%4]),smith:true},area,n,hour);
   assert.ok(folk.every(p=>free(p.x,p.y,area)&&p.ask&&p.say));
   all.push(...folk.map(v=>v.name));
  }
  assert.equal(new Set(all).size,19);assert.equal(all.length,19);
 }
});
for(const [idx,k] of Object.keys(CLASSES).entries())test(k+' · 108 stages, side quests, early boss, meals, checkpoint reload',()=>{
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
 let book=roster(storage);book.create('Scout',k);book.town('visit');
 const progress=book.active.progress;
 progress.persist=(player,reward)=>book.save(progress,player,reward);
 progress.restore=p=>restoreGear(p,book.active);
 progress.deposit=item=>{book.deposit(item);return true};
 const g=new Game(progress,{movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false});
 assert.throws(()=>book.town('meal'));
 for(const {id:region} of regions)for(let step=0;step<3;step++)for(let leg=0;leg<6;leg++){
  const n=18*region+step*6+leg,mode=0;
  for(const hard of [1,2])assert.throws(()=>book.town('depart',{region,step,leg,mode:hard,choice:0}),/Geschichte/);
  if(step===0&&leg===0)book.town('errand',region);
  assert.throws(()=>book.town('depart',{region,step,leg:leg+1}));
  assert.throws(()=>book.town('depart',{region,step:step+1}));
  if(n===1){book.town('meal');assert.throws(()=>book.town('meal'))}
  const meal=book.state.town.meal;
  if(step===2&&!leg)assert.throws(()=>book.town('depart',{region,step}));
  for(const item of book.active.bag){
   if(!item.locked&&!Object.values(book.active.equipped).includes(item.id))book.work(item.id,'break',item.revision||0);
  }
  book.town('depart',{region,step,leg,mode,choice:idx%2});const t=book.state.town;progress.gold=t.gold;
  assert.equal(t.meal,false);
  g.start(k,9141+idx*121+n,t.expedition,region,[],null,{step,meal,leg,mode,sideActive:!step&&!leg});
  assert.equal(g.dungeon.rooms.length,g.journey.size);
  assert.equal(g.dungeon.rooms.some(r=>r.type==='boss'),step===2&&leg===5);
  const rooms=g.dungeon.forest?g.journey.targets.map(id=>g.dungeon.rooms[id]):g.dungeon.rooms.filter(r=>r.type==='combat');
  if(region&&step&&leg===5)rooms.unshift(g.dungeon.rooms.find(r=>r.type===(step===1?'elite':'boss')));
  if(n===107){
   const b=rooms.shift();Object.assign(g.player,{x:b.cx,y:b.cy});g.entrance(b);
   assert.equal(b.visited,false);assert.equal(g.getActiveBoss(),null);rooms.push(b);
  }
  if(!step&&!leg){
   const chest=g.dungeon.rooms.find(r=>r.type==='treasure');
   Object.assign(g.player,{x:chest.cx,y:chest.cy});g.entrance(chest);g.selectUpgrade(g.upgradeChoices[0].id);
   if(region>=2){
    const special=g.dungeon.rooms.find(r=>r.type===[null,null,'camp','trap','library','event'][region]);
    Object.assign(g.player,{x:special.cx,y:special.cy});g.entrance(special);
    if(region===2)assert.ok(g.chooseEvent('rest'));
    if(region===4)assert.ok(g.chooseEvent('rune'+special.runeAnswer));
    if(region===5){assert.ok(g.chooseEvent('challenge'));rooms.unshift(special)}
   }
   if(region===1)rooms.sort((a,b)=>Number(!!b.cache)-Number(!!a.cache));
   if(region===5)rooms.splice(1,0,g.dungeon.rooms.find(r=>r.type==='elite'));
   else rooms.unshift(g.dungeon.rooms.find(r=>r.type==='elite'));
  }
  for(const room of rooms){
   Object.assign(g.player,{x:room.cx,y:room.cy});g.entrance(room);
   for(let j=0;j<1200&&!room.cleared;j++){
    for(const enemy of [...g.enemies])if(enemy.hp>0)g.hitEnemy(enemy,80,{x:1,y:0});
    g.update(1/60);
    if(g.mode==='upgrade')g.selectUpgrade(g.upgradeChoices[0].id);
   }
   assert.ok(room.cleared);
   if(room.type==='boss'){
    assert.equal(!!g.exitPortal,n===107||n===17);assert.ok(g.loot.some(d=>d.item?.slot===g.journey.target)||g.player.inventory.some(d=>d.slot===g.journey.target));
   }
   if(g.exitPortal)break;
  }
  assert.ok(objective(g).done);assert.ok(g.exitPortal);
  assert.equal(book.state.town.atlas.progress,region);
  assert.equal(book.state.town.atlas.step,step);
  const {x,y}=g.exitPortal;
  Object.assign(g.player,{x:x+105,y});for(let j=0;j<95;j++)g.update(1/60);
  Object.assign(g.player,{x,y});g.update(1/60);assert.equal(g.mode,'victory');
  const loot=[...book.active.bag,...book.state.stash].filter(i=>i.id===g.journey.prize.id);
  assert.equal(loot.length,1);
  if(step===2&&leg===5){
   assert.equal(loot[0].slot,g.journey.target);
   assert.ok(book.active.bag.some(v=>v.relic===region&&v.classes.includes(k)));
  }
  const saved=book.state.town;g.saveStatistics();assert.deepEqual(saved,book.state.town);
  book=roster(storage);const a=book.state.town.atlas;
  assert.equal(a.progress*18+a.step*6+a.leg,n+1);assert.equal(book.state.town.wins,n+1);
  assert.equal(progress.bossKills,a.progress);assert.ok(a.playSeconds>0);
  if(!n){book.town('build');book.town('sharpen',book.active.bag[0].id)}
  if(!step&&!leg){
   assert.equal(a.errands[region],2);
   book.town('errand',region);assert.throws(()=>book.town('errand',region));
  }
  if(step===2&&leg===5)assert.equal(a.stock[region],7);
 }
 assert.ok(book.state.town.gold<5500);
 for(const {id:region} of regions)for(const mode of [1,2]){
  book.town('depart',{region,step:2,leg:5,mode});
  assert.equal(book.state.town.voyage.mode,mode);
 }
});
test('legacy city with six fragments can replay without losing rank access or funds',()=>{
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
 const book=roster(storage);book.create('Scout','hunter');book.town('visit');
 const save=book.state;
 Object.assign(save.town,{smith:true,gold:3420,wood:219,stone:138,iron:107});
 Object.assign(save.town.atlas,{progress:6,built:[0,1]});delete save.town.atlas.step;
 book.restore(JSON.stringify(save));book.town('replay');
 assert.throws(()=>book.town('replay'));
 const t=roster(storage).state.town;
 assert.equal(t.atlas.replay,0);assert.equal(t.atlas.progress,6);
 assert.deepEqual(t.atlas.built,[0,1]);
 assert.equal(t.gold,3420);assert.equal(t.wood,219);
 book.town('depart',{region:0,step:0});
 const event={id:book.state.town.expedition,step:0,leg:0,rooms:3,returned:false};
 const progress=book.active.progress;progress.gold=t.gold;
 book.save(progress,null,event);assert.equal(book.state.town.atlas.replay,0);
 book.save(progress,null,{...event,returned:true});assert.equal(roster(storage).state.town.atlas.replayLeg,1);
});

import {route} from '../src/town.js';
import {outside} from '../src/quarter.js';
import {camera,districtAt} from '../src/districts.js';
import {trophy,hitPower,lore} from '../src/relics.js';
import {chapter} from '../src/chapters.js';
import {generateDungeon} from '../src/dungeon.js';
import {TILE} from '../src/data.js';
import {prepareRegion} from '../src/campaign.js';

test('continuous walking routes from the fire to all five districts',()=>{
 const found=new Set();
 for(const s of outside){
  const path=route({x:360,y:360},s.x,s.y+34,-1);
  const end=path.at(-1);
  assert.ok(Math.hypot(end.x-s.x,end.y-s.y-34)<7,s.name);
  assert.equal(districtAt(end.x,end.y),s.area);found.add(s.area);
  for(const p of path){
   assert.ok(free(p.x,p.y,-1));
   const v=camera(p,false);
   assert.ok(p.x>=v.x&&p.x<v.x+720&&p.y>=v.y&&p.y<v.y+460);
  }
 }
 assert.equal(found.size,5);
});

test('each class can use each regional relic and trigger its power',()=>{
 const names=new Set();
 for(const k of Object.keys(CLASSES))for(const r of regions){
  const w=trophy(()=>.37,k,r.id);
  assert.ok(w.locked&&lore(w).includes(r.name));
  names.add(w.name);
  const p={equipment:{weapon:w},hp:10,maxHp:20,abilityCooldown:2},e={type:'boss',hp:2,maxHp:10};
  let factor;
  for(let n=0;n<6;n++)factor=hitPower(p,e);
  assert.equal([p.shield,factor,p.hp,e.slow,p.abilityCooldown,factor][r.id],[8,1.18,15,2,1,1.25][r.id]);
 }
 assert.equal(names.size,36);
});

test('regional layouts keep every mission and exit reachable across 540 maps',()=>{
 for(const r of regions)for(let step=0;step<3;step++)for(let leg=0;leg<6;leg++)for(let j=1;j<=5;j++){
  const d=generateDungeon(2000*r.id+100*step+10*leg+j,{forest:true,act:r.id,chapterSize:chapter(r.id,step,leg).size});
  prepareRegion(d,r);
  assert.equal(d.rooms.reduce((n,r)=>n+r.links.length,0),2*(d.rooms.length-1));
  assert.ok(d.rooms.every(r=>r.links.length<=3));
  assert.equal(d.rooms[d.bossId].links.length,1);
  const key=(x,y)=>Math.floor(y/TILE)*d.width+Math.floor(x/TILE);
  const q=[key(d.start.x,d.start.y)],seen=new Set(q);
  for(const a of q)for(const b of [a-1,a+1,a-d.width,a+d.width]){
   if(seen.has(b))continue;
   if(d.canMove((b%d.width+.5)*TILE,(Math.floor(b/d.width)+.5)*TILE,14)){seen.add(b);q.push(b)}
  }
  for(const room of d.rooms)assert.ok(seen.has(key(room.cx,room.cy)),r.name+' '+j+' '+room.type);
  const boss=d.rooms[d.bossId];
  assert.ok(d.canMove(boss.cx+105,boss.cy,14));
 }
});

test('one forge, residential plots and accessible fast travel landings',()=>{
 assert.deepEqual(outside.filter(s=>/schmiede/i.test(s.name)).map(s=>s.area),[6]);
 assert.equal(new Set(outside.map(v=>v.id)).size,outside.length);
 for(const v of outside)assert.ok(free(v.x,v.y+46,-1),v.name);
 for(let i=0;i<6;i++)assert.equal(free(302+66*i,460+320,-1),false);
});

test('open streets cross former boundaries and the pier ends at the sea',()=>{
 for(const x of [720,1440])for(let y=214;y<=438;y+=8)assert.ok(free(x,y,-1));
 for(let x=80;x<1500;x+=8)assert.ok(free(x,460,-1));
 assert.ok(free(1080,854,-1));
 for(const x of [880,1080,1320,1850])assert.equal(free(x,880,-1),false);
});
test('city plan walks to a usable position at every destination',()=>{
 for(const s of outside){
  const end=route({x:360,y:228},s.x,s.y+44,-1).at(-1);
  assert.ok(Math.hypot(end.x-s.x,end.y-s.y-44)<6,s.name);
  assert.equal(districtAt(end.x,end.y),s.area,s.name);
 }
});

import {woodland,forestEntry,forestTarget,patrol} from '../src/wildwood.js';
import {trail} from '../src/quest-guide.js';
import {pattern} from '../src/campaign.js';
const woods=n=>chapter(0,Math.floor(n/6),n%6,0);
test('forest paths, gates and objectives work for every stage and seed',()=>{
 for(let n=0;n<18;n++)for(const seed of [0,42,9876,0xffffffff]){
  const m=woods(n),d=woodland(seed,m),g={dungeon:d,player:{...d.start},journey:m,playSound(){}};
  assert.ok(d.tracks.length>d.rooms.length);
  assert.ok(!d.rooms[m.start].main);
  assert.equal(d.rooms.filter(r=>r.type==='event').length,1);
  assert.ok(d.rooms.some(r=>r.spring));
  assert.equal(d.canMove(d.rooms[21].cx,d.rooms[21].cy),false);
  for(const id of m.targets){
   const r=d.rooms[id];
   if(!n)assert.equal(trail(g).at(-1),r);else assert.deepEqual(trail(g),[]);
   assert.equal(forestTarget(g),r);
   assert.ok(d.canMove(r.cx,r.cy,16));
   Object.assign(g.player,{x:r.cx,y:r.cy});r.cleared=true;
  }
  d.mineOpen=n===17;
  for(const track of d.tracks)for(const {x,y} of track.points)
   assert.ok(d.canMove(x,y,16),'track '+track.a+' → '+track.b+' at '+x+','+y);
  assert.equal(d.stones,undefined);
 }
});
test('sealed mine, three root attacks, patrol awareness and no premature Titan',()=>{
 const journey=woods(17),dungeon=woodland(982,journey),r=dungeon.rooms[17];
 const g={journey,dungeon,player:{x:r.cx,y:r.cy},time:1,createEffect(){},region:regions[0],hazards:[]};
 assert.equal(forestEntry(g,r),false);
 assert.equal(r.visited,undefined);
 const e={x:r.cx-40,y:r.cy,hp:100,maxHp:100,boss:{},homeRoom:17,spawnIndex:0,radius:14};
 for(const [phase,hp] of [[1,98],[2,50],[3,12]]){
  e.hp=hp;g.hazards=[];pattern(g,e,7);
  assert.equal(e.boss.roots,phase);assert.ok(g.hazards.length>=4);
  assert.ok(g.hazards.every(h=>h.time>1&&h.regional));
 }
 e.hp=100;g.player.x=r.cx+218;
 assert.ok(patrol(g,e,.03));assert.notEqual(e.x,r.cx-40);
 g.player.x=e.x;assert.equal(patrol(g,e,.03),false);
});
for(const seed of [1701,44,3501,13])for(const k of Object.keys(CLASSES))test(k+' · '+seed+' · walk through the gate and free Borin with normal attacks',()=>{
 const storage=new Map(),book=roster({getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)});
 book.create('Scout',k);book.town('visit');
 const progress=book.active.progress;
 progress.restore=p=>restoreGear(p,book.active);
 progress.persist=(player,reward)=>book.save(progress,player,reward);
 let tick=0,target,dir,move;
 const g=new Game(progress,{movement:()=>move,aiming:()=>dir,attacking:()=>!!target&&(k!=='alchemist'||tick%9!==0),
  consumeDash:()=>false,consumeAbility:ready=>ready&&!!target,consumeLobRelease:()=>!!target&&tick%9===0,
  lobTarget:()=>target&&({x:target.x,y:target.y})});
 book.town('depart',{region:0,step:0,leg:0,mode:0});
 g.start(k,seed,book.state.town.expedition,0,[],null,{step:0,leg:0,mode:0});
 const p=g.player,dist=t=>Math.hypot(t.x-p.x,t.y-p.y);
 const aim=t=>({x:(t.x-p.x)/Math.max(1,dist(t)),y:(t.y-p.y)/Math.max(1,dist(t))});
 for(;tick<4200&&g.mode==='playing'&&!g.exitPortal;tick++){
  const r=forestTarget(g);
  target=g.enemies.filter(e=>e.hp>0).sort((a,b)=>dist(a)-dist(b))[0];
  const dest={x:r.cx,y:r.cy};
  dir=aim(target||dest);
  const reach=k==='warrior'?46:164;
  move=target?dist(target)>reach?dir:{x:0,y:0}:dist(dest)>10?dir:{x:0,y:0};
  g.update(1/30);
  if(g.mode==='upgrade')g.selectUpgrade(g.upgradeChoices[0].id);
 }
 assert.ok(g.exitPortal,[k,g.mode,g.time,p.hp,p.x,p.y,g.clearCount,g.enemies.length].join(' '));
});

test('three independent open areas, no locked paths, only the tutorial draws a line',()=>{
 const layouts=new Set();
 for(const n of [0,6,12]){
  const m=woods(n),d=woodland(345,m);
  const g={journey:m,dungeon:d,player:{...d.start}};
  assert.equal(d.width*d.height,120*88);
  assert.ok(d.tiles.filter(t=>!t).length>6000);
  layouts.add(d.rooms.map(r=>r.cx+'/'+r.cy).join(','));
  d.arena=d.rooms[1];
  for(const r of d.rooms)if(r.id!==21)assert.ok(d.canMove(r.cx,r.cy,14,true));
  assert.equal(trail(g).length>0,n===0);
 }
 assert.equal(layouts.size,3);
});
for(const k of Object.keys(CLASSES))test(k+' · packs exist before entry, retreat, reverse objectives, no chest reset',()=>{
 const data=new Map(),book=roster({getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)});
 book.create('Scout',k);book.town('visit');
 const g=new Game(book.active.progress,{movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false});
 g.start(k,122,1,0,[],null,{step:0,leg:1,mode:0});
 const d=g.dungeon,rooms=d.rooms;
 const go=r=>{Object.assign(g.player,{x:r.cx,y:r.cy});g.entrance(r)};
 const first=rooms[9],pack=first.pack;
 assert.ok(pack.length&&pack.every(e=>d.canMove(e.x,e.y,e.radius)));
 assert.equal(g.enemies.length,0);
 go(first);assert.ok(pack.every(e=>g.enemies.includes(e)));
 go(rooms[3]);g.update(.03);assert.ok(pack.every(e=>!g.enemies.includes(e)));
 go(first);g.update(.03);assert.ok(pack.every(e=>g.enemies.includes(e)));
 for(const r of [first,rooms[8]]){
  go(r);
  for(let i=0;i<180&&!r.cleared;i++){
   for(const e of [...g.enemies])if(e.hp>0)g.hitEnemy(e,120,{x:1,y:0});
   g.update(1/30);
   if(g.mode==='upgrade')g.selectUpgrade(g.upgradeChoices[0].id);
  }
  assert.ok(r.cleared);
 }
 assert.ok(g.exitPortal);
 go(rooms[6]);assert.ok(rooms[6].cleared);
 const next=woodland(997,woods(2),d);
 assert.ok(next.rooms[6].spent&&next.rooms[6].visited);
 assert.equal(next.rooms[5].pack,rooms[5].pack);
 assert.equal(next.start.x,g.exitPortal.x);
});
