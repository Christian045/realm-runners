import test from 'node:test';
import assert from 'node:assert/strict';
import {roster,KEY} from '../src/characters.js';
import {plans,rate,limit,project} from '../src/economy.js';
import {CLASSES} from '../src/data.js';
function setup(kind='mage'){
 let now=1000000000;
 const data=new Map(),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 const load=()=>roster(storage,()=>now);
 const r=load();r.create('A',kind);r.town('visit');
 const old=r.state;old.town={stage:1,smith:true,forge:true,gold:100000,wood:100000,stone:100000,iron:100000};
 r.restore(JSON.stringify(old));
 const build=key=>r.town('construct',{key,level:project(r.state.town,key).n});
 const job=(index,job)=>r.town('assign',{index,job});
 return {r,load,build,job,storage,advance:h=>now+=3600000*h};
}
for(const k of Object.keys(CLASSES))test(k+' · all seven stages and upgrades',()=>{
 const {r,build,load,job}=setup(k);
 assert.throws(()=>build('hall'));assert.throws(()=>build('wood'));
 build('homes');assert.throws(()=>job(0,'wood'));build('hall');
 const save=r.state;save.town.wins=36;r.restore(JSON.stringify(save));
 for(let stage=2;stage<=7;stage++){
  assert.equal(load().state.town.stage,stage);
  for(const key of Object.keys(plans))while(project(r.state.town,key).ready)build(key);
  if(stage<7)build('hall');
 }
 assert.throws(()=>build('hall'));assert.equal(r.state.town.jobs.length,12);
 for(let i=0;i<12;i++)job(i,['wood','iron','stone'][i%3]);
 assert.equal(rate(r.state.town,'wood'),336);
 assert.equal(limit(r.state.town),700);
 for(let i=0;i<9;i++)r.town('sharpen',r.active.equipped.weapon);
 assert.throws(()=>r.town('sharpen',r.active.equipped.weapon));
 r.create('B','hunter');assert.equal(load().state.town.stage,7);
});
function village(){
 const x=setup(),{r,build,job}=x;
 build('homes');build('hall');build('wood');build('store');build('homes');
 const s=r.state;s.town.wins=4;r.restore(JSON.stringify(s));build('hall');build('stone');build('iron');
 const next=r.state;Object.assign(next.town,{wood:0,stone:0,iron:0});r.restore(JSON.stringify(next));job(0,'wood');return x;
}
for(const h of [0,1,8,24,-1])test('offline '+h+' hours, single payout',()=>{
 const {advance,load}=village();advance(h);load().town('tick');load().town('tick');
 assert.equal(load().state.town.wood,12*Math.max(0,Math.min(h,8)));
});
test('job switch settles old rate, full storage, rollback, duplicate levels',()=>{
 const {r,advance,job,build,storage}=village();
 advance(.5);job(0,'stone');advance(.5);r.town('tick');
 assert.equal(r.state.town.wood,6);assert.equal(r.state.town.stone,4);
 job(1,'stone');assert.throws(()=>job(2,'stone'));
 const raw=storage.getItem(KEY);assert.throws(()=>build('wood'));assert.equal(storage.getItem(KEY),raw);
 const p=r.state;p.town.wood=199;p.town.stone=350;r.restore(JSON.stringify(p));
 job(0,'wood');advance(1);r.town('tick');assert.equal(r.state.town.wood,200);assert.equal(r.state.town.stone,350);
 assert.throws(()=>r.town('construct',{key:'wood',level:1}));
 job(0,null);advance(1);r.town('tick');assert.equal(r.state.town.wood,200);
});
