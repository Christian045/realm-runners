import test from 'node:test';
import assert from 'node:assert/strict';
import {rollGear,slots,validateGear,tiers,recipes} from '../src/workshop.js';
import {roster,restoreGear} from '../src/characters.js';
import {CLASSES} from '../src/data.js';
import {AFFIXES} from '../src/affixes.js';
import {ITEM_SETS} from '../src/buildcraft.js';
import {Game} from '../src/game.js';
import {canEquip,describeStats,itemStats,manageGear} from '../src/loot.js';

function setup(k){
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
 const book=roster(storage);book.create('Scout',k);book.town('visit');
 return {book,storage};
}
const ids=new Set();
for(const k of Object.keys(CLASSES)){
 test(k+' · 10k each normal, elite, boss and focused drops',()=>{
  let seed=903;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [pool,allowed] of [tiers.slice(0,4),tiers.slice(2,4),tiers.slice(2),tiers.slice(2)].entries()){
   const seen=new Set();
   for(let j=0;j<10000;j++){
    const target=pool===3?Object.keys(slots)[j%6]:'';
    const i=rollGear(rng,j%12,k,pool!==0,pool>=2,target);
    validateGear(i);assert.ok(canEquip(i,k));assert.ok(!ids.has(i.id));ids.add(i.id);
    assert.ok(!i.affix||AFFIXES[i.affix]);assert.ok(!i.setId||ITEM_SETS[i.setId]);
    assert.ok(Object.values(i.stats).every(Number.isFinite));seen.add(i.rarity);
    if(target)assert.equal(i.slot,target);
   }
   assert.deepEqual(seen,new Set(allowed));
  }
 });
 test(k+' · old starter, recipes, atomic failures, storage, combat',()=>{
  const {book,storage}=setup(k),s=book.state,id=book.active.bag[0].id;
  Object.assign(s.town,{smith:true,forge:true,stage:5,jobs:[null,null],iron:100,gold:1000});
  s.town.levels.homes=1;s.heroes[0].bag[0].level=10;
  book.restore(JSON.stringify(s));
  const item=()=>book.active.bag[0],act=a=>book.work(id,a,item().revision||0);
  const reject=fn=>{const before=book.state;assert.throws(fn);assert.deepEqual(book.state,before)};
  reject(()=>act('rare'));reject(()=>act('sell'));
  const ready=book.state;ready.heroes[0].shards=100;book.restore(JSON.stringify(ready));
  act('lock');reject(()=>book.town('sharpen',id));reject(()=>act('rare'));
  act('remove');reject(()=>act('break'));reject(()=>act('sell'));
  assert.equal(manageGear({mode:'inventory',player:{inventory:[item()],equipment:{}}},id,'sell'),false);
  act('lock');act('rare');assert.equal(book.state.town.gold,965);assert.equal(book.active.shards,98);
  reject(()=>book.work(id,'add-hp',0));
  act('add-hp');act('roll-0');assert.notEqual(item().mods[0].key,'hp');
  if(item().mods[0].rank<3)act('rank-0');
  if(item().mods[0].key!=='damage')act('add-damage');
  act('drill');const damage=item().stats.damage;
  act('gem-0-ruby');assert.equal(item().stats.damage,damage+3);act('clear-0');assert.equal(item().stats.damage,damage);
  act('gem-0-ruby');act('set-ember');act('effect-burn');
  const before=item();book.transfer(id,false);book.transfer(id,true);assert.deepEqual(item(),before);
  act('equip');book.filters('armor','epic');
  const hero=roster(storage).active;
  const base={kind:k,damage:12,hp:100,maxHp:100,crit:0,guard:0,leech:0,speed:150};
  const p={...base};restoreGear(p,hero);assert.equal(p.target,'armor');assert.equal(p.threshold,'epic');
  for(const [key,n] of Object.entries(itemStats(item())))assert.equal(p[key],base[key]+n);
  assert.ok(describeStats(item()).includes('+'+item().stats.damage+' Schaden'));
  act('remove');act('break');assert.equal(book.active.bag.length,0);
 });
 test(k+' · overflow to stash and blocked drop',()=>{
  const {book}=setup(k),s=book.state;
  const next=()=>rollGear(Math.random,2,k,false,false);
  while(s.heroes[0].bag.length<18)s.heroes[0].bag.push(next());
  s.stash=Array.from({length:59},next);book.restore(JSON.stringify(s));
  const progress=book.active.progress;
  progress.persist=p=>book.save(progress,p);
  progress.restore=p=>restoreGear(p,book.active);
  progress.deposit=i=>{try{book.deposit(i);return true}catch{return false}};
  const g=new Game(progress,{movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false});
  g.start(k,903);const {x,y}=g.player;
  const a=g.dropGear(x,y),b=g.dropGear(x,y);g.update(1/60);
  assert.equal(book.state.stash.at(-1).id,a.id);assert.ok(g.loot.some(d=>d.item?.id===b.id));assert.equal(g.runCoins,0);
 });
}
test('rare weapon can beat legendary for damage, ascension limited',()=>{

 const legendary=rollGear(()=>.1,0,'warrior',true,true);
 assert.equal(legendary.rarity,'legendary');assert.ok(recipes(legendary).some(r=>r.id==='ascend'));
 const strong=rollGear(()=>.49,10,'warrior',false,false,'weapon');

 const rng=[.01,.2];
 const weapon=rollGear(()=>rng.shift()??.1,10,'warrior',true,false);
 assert.equal(weapon.slot,'weapon');assert.equal(weapon.rarity,'rare');assert.ok(weapon.stats.damage>legendary.stats.damage);
 assert.ok(!recipes(strong).some(r=>r.id==='ascend'));
});
