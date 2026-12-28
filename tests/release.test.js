import test from 'node:test';
import assert from 'node:assert/strict';
import {roster} from '../src/characters.js';
import {missing} from '../src/loadouts.js';
import {CLASSES} from '../src/data.js';
import {measure} from '../src/practice.js';
import {simulate,validate,translate,stick,defaults,controller} from '../src/controls.js';
import {Game} from '../src/game.js';
import {defaultProgress} from '../src/progression.js';
import {Input} from '../src/input.js';

function setup(k){
 const data=new Map(),storage={getItem:key=>data.get(key)??null,setItem:(key,v)=>data.set(key,v)};
 const b=roster(storage);b.create('Scout',k);b.town('visit');
 return {b,storage};
}
for(const k of Object.keys(CLASSES)){
 test(k+' · three presets, old saves, missing gear and training isolation',()=>{
  const {b,storage}=setup(k),s=b.state;
  delete s.heroes[0].sets;b.restore(JSON.stringify(s));
  for(let i=0;i<3;i++){
   const build=b.active.build;build.path=i;build.depth=[0,0,0];build.depth[i]=1;build.runes[i]=i+1;
   b.customize(build);b.loadout(i,'save');
   const h=b.active,before=structuredClone(h),result=measure(h);
   assert.ok(result.dps>0&&result.intervals.every(v=>v>0));assert.deepEqual(before,h);
   assert.deepEqual(result,measure(h));
  }
  const reloaded=roster(storage);reloaded.loadout(1,'load');
  assert.equal(reloaded.active.build.path,1);
  const id=reloaded.active.equipped.weapon;reloaded.work(id,'remove',0);reloaded.transfer(id,false);
  const old=reloaded.state;assert.equal(missing(reloaded.active,reloaded.active.sets[0]).length,1);
  assert.throws(()=>reloaded.loadout(0,'load'));assert.deepEqual(old,reloaded.state);
  reloaded.transfer(id,true);reloaded.loadout(0,'load');assert.equal(reloaded.active.equipped.weapon,id);
  const corrupt=reloaded.state;corrupt.heroes[0].sets[0].build.depth[0]=100;
  assert.throws(()=>reloaded.restore(JSON.stringify(corrupt)));
  reloaded.create('Other',k);assert.deepEqual(reloaded.active.sets,[null,null,null]);
 });
 test(k+' · frame pacing and loot history',()=>{
  for(const fps of [30,60,120]){
   const p=defaultProgress();p.persist=()=>true;
   const game=new Game(p,{movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),attacking:()=>false,consumeDash:()=>false,consumeAbility:()=>false});
   game.start(k,50);let remainder=0;
   for(let j=0;j<fps*3;j++)remainder=simulate(remainder,1/fps,dt=>game.update(dt));
   assert.ok(Math.abs(game.time-3)<1e-6);
   simulate(remainder,2,dt=>game.update(dt));assert.ok(Math.abs(game.time-3.05)<1e-6);
   for(let n=0;n<40;n++)game.logLoot({name:String(n),rarity:'rare'},'Lager');
   assert.equal(game.lootLog.length,30);assert.equal(game.lootLog[0].name,'39');
   game.start(k,51);assert.equal(game.lootLog.length,0);
  }
 });
}
test('key conflicts, dead zone and virtual standard pad',()=>{
 const v=validate(defaults());v.keys.KeyI='KeyB';validate(v);
 assert.equal(translate(v.keys,'KeyI'),'');assert.equal(translate(v.keys,'KeyB'),'KeyI');
 v.keys.KeyF='KeyB';assert.throws(()=>validate(v));
 assert.equal(stick(.1,.05).x,0);
 const input=Object.create(Input.prototype);
 Object.assign(input,{keys:new Set(),mouse:{},stick:{x:0,y:0}});
 const pad={mapping:'standard',axes:[-1,0,1,0],buttons:Array.from({length:16},()=>({pressed:false}))};
 globalThis.window={addEventListener(){}};
 globalThis.document={hasFocus:()=>true,querySelectorAll:()=>[]};
 Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>[pad]}});
 let skills=0;
 const poll=controller(input,{mode:'playing'},()=>skills++);
 poll();for(const n of [1,2,5,7])pad.buttons[n].pressed=true;
 poll();poll();assert.equal(skills,1);
 assert.ok(input.dashQueued&&input.abilityQueued&&input.padFire);
 assert.equal(input.movement().x,-1);assert.equal(input.aiming().x,1);
 pad.buttons[7].pressed=false;poll();assert.ok(input.consumeLobRelease());
 navigator.getGamepads=()=>[];poll();assert.equal(input.movement().x,0);
});
