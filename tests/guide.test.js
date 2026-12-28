import test from 'node:test';
import assert from 'node:assert/strict';
import {accounts} from '../server/accounts.mjs';
import {roster} from '../src/characters.js';
import {nextQuest,lesson,trail} from '../src/quest-guide.js';
import {expeditionPlan,spawnParty} from '../src/expedition.js';
import {pattern} from '../src/campaign.js';
import {generateDungeon} from '../src/dungeon.js';
import {once} from 'node:events';

function device(){
 const m=new Map();
 return roster({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)});
}
test('two devices, account isolation, stale writes and deletion',async t=>{
 const origin='https://game.example',app=accounts(':memory:',origin);
 app.listen(0,'127.0.0.1');await once(app,'listening');t.after(()=>app.close());
 const url='http://127.0.0.1:'+app.address().port+'/api/saves';
 const send=(method,key,data,rev=0)=>fetch(url,{method,headers:{origin,'Content-Type':'application/json','If-Match':String(rev),...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify(data)});
 const a=device(),b=device();a.create('Borin','warrior');a.town('visit');
 const {key}=await (await send('POST',null,{})).json();
 assert.equal(key.length,43);
 assert.equal((await send('PUT',key,{broken:true})).status,400);
 assert.equal((await send('PUT',key,a.state)).status,200);
 const snapshot=await (await send('GET',key)).json();b.restore(JSON.stringify(snapshot.save));
 assert.equal(b.active.name,'Borin');assert.equal(b.active.bag.length,1);
 b.rename(b.active.id,'Fenja');
 assert.equal((await send('PUT',key,b.state,1)).status,200);
 assert.equal((await send('PUT',key,a.state,1)).status,409);
 assert.equal((await send('GET','q'.repeat(43))).status,401);
 const other=await (await send('POST',null,{})).json();
 assert.equal((await (await send('GET',other.key)).json()).save,null);
 assert.equal((await send('DELETE',key,undefined,2)).status,200);
 assert.equal((await send('GET',key)).status,401);
});
test('automatic story, tutorial and final quest',()=>{
 const b=device();b.create('Nela','mage');b.town('visit');
 const t=b.state.town;
 assert.equal(lesson(t,b.active)[2],'guide');t.smith=true;
 assert.equal(lesson(t,b.active)[2],'forge');
 for(let i=0;i<108;i++){
  Object.assign(t.atlas,{progress:Math.floor(i/18),step:Math.floor(i/6)%3,leg:i%6});
  const q=nextQuest(t);assert.equal(q.m.leg,i%6);assert.ok(q.story);
 }
 assert.equal(nextQuest(t).m.kind,'boss');
 t.atlas.progress=6;assert.ok(nextQuest(t).done);
});
test('gold trail follows linked doors and respects the last seal',()=>{
 const rooms=[{id:0,links:[2],cleared:true},{id:1,links:[2],type:'boss'},{id:2,links:[0,1],type:'combat'}];
 const g={journey:{need:1,kind:'boss'},player:{},dungeon:{roomAt:()=>rooms[0],rooms}};
 assert.deepEqual(trail(g).map(r=>r.id),[0,2]);rooms[2].cleared=true;
 assert.deepEqual(trail(g).map(r=>r.id),[0,2,1]);
});
test('Varek alternates attack patterns with a late danger zone',()=>{
 const g={region:{id:5},journey:{kind:'boss'},player:{x:0,y:0},hazards:[],createEffect(){},dungeon:{canMove:()=>true}};
 const e={hp:100,maxHp:100,boss:{}};
 for(const n of [8,13,9]){
  g.hazards=[];pattern(g,e,8);assert.equal(g.hazards.length,n);
  if(n===13)e.hp=20;
 }
});
test('solo scaling, group roster, independent spawns',()=>{
 const team=['mage','summoner','warrior','hunter'].map((kind,i)=>({kind,id:'p'+i}));
 assert.equal(expeditionPlan(3,team.slice(0,1)).healthScale,1);
 assert.throws(()=>expeditionPlan(3,[team[0],team[0]]));
 const plan=expeditionPlan(4,team);
 for(let seed=0;seed<64;seed++){
  const d=generateDungeon(seed,{forest:true,chapterSize:15});
  const heroes=spawnParty(plan,d);
  assert.equal(new Set(heroes.map(h=>h.x+','+h.y)).size,4);
  assert.ok(heroes.every(h=>d.canMove(h.x,h.y,14)));
 }
});

import {followRoute} from '../src/town.js';
test('town movement follows the same bends at 20 and 120 fps',()=>{
 for(const fps of [20,30,60,120]){
  const p={x:0,y:0};
  const path=Array.from({length:36},(_,i)=>i<16?{x:(i+1)*8,y:0}:{x:128,y:(i-15)*8});
  for(let n=0;n<fps;n++)followRoute(p,path,208/fps);
  assert.ok(Math.abs(p.x-128)<.001&&Math.abs(p.y-80)<.001);
 }
});
