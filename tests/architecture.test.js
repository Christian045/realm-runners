import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {position,elevation,project,unproject,groundPick,traverse} from '../src/space.js';
import {findPath} from '../src/navigation.js';
import {presentation,actorState,appearance} from '../src/scene.js';
import {Simulation} from '../src/simulation.js';
import {defaultProgress} from '../src/progression.js';
import {CLASSES} from '../src/data.js';
import {ITEM_BASES} from '../src/loot.js';
import {localTown,moveTown,daylight} from '../src/town-world.js';
import {contactTime} from '../src/action-time.js';
import {KNIGHT_CLIPS} from '../src/knight-animation.js';
import {HERO_CLIPS} from '../src/hero-animation.js';

test('simulation, map, town and pose descriptions have no drawing or DOM dependencies',()=>{
 const seen=new Set();
 function visit(name){
  if(seen.has(name))return;
  seen.add(name);
  const code=readFileSync(new URL('../src/'+name+'.js',import.meta.url),'utf8');
  assert.doesNotMatch(code,/\b(?:document|window|localStorage)\s*\.|new Image\(|\.(?:drawImage|getContext|fillRect|strokeStyle|fillStyle|beginPath)\b/,name);
  for(const [,child] of code.matchAll(/(?:from\s*|import\s*\(?\s*)['"]\.\/([\w-]+)\.js/g))visit(child);
 }
 for(const root of ['simulation','town-world','scene'])visit(root);
 assert.ok(seen.size>30);
});
test('screen roundtrip at non-native zoom and custom world picking',()=>{
 const view={x:55,y:-12,w:900,h:450},rect={left:34,top:15,width:600,height:300};
 const a={x:145,y:33},b=project(a,rect,view);
 assert.deepEqual(unproject(b.x,b.y,rect,view),a);
 view.pick=()=>({x:1,y:2,z:5,layer:2});
 assert.equal(groundPick(b,{},view,rect).layer,2);
});
test('overlapping bridge and road require a link shared by movement and BFS',()=>{
 const start=position({x:0,y:0}),goal={...start,layer:1,z:12};
 const slope={from:start,to:{x:2,y:0,z:12}};
 assert.equal(elevation(slope,{x:1,y:0}),6);
 assert.equal(elevation({...slope,steps:2},{x:1.75,y:0}),6);
 const map={canMove:()=>true,neighbors:p=>[{x:p.x+(p.layer?-1:1),y:0}],
  surface:(p,x)=>p.layer?goal:x===2?{z:12,layer:1,link:true}:{z:6}};
 assert.deepEqual(findPath(map,start,goal).map(p=>p.z),[6,12,12,12]);
 map.surface=()=>goal;
 assert.equal(traverse(map,start,1,0,1,false),false);
 assert.deepEqual(findPath(map,start,goal),[]);assert.equal(start.x,0);
});
test('simulation contacts agree with all existing authored release markers',()=>{
 for(const clips of [KNIGHT_CLIPS,HERO_CLIPS])for(const [clip,spec] of Object.entries(clips)){
  const marker=spec.hitFrame??spec.releaseFrame;
  if(marker!=null)assert.equal(contactTime({duration:1,clip},clips===KNIGHT_CLIPS),marker/spec.frames);
 }
});
test('residents are actionable before any drawing and movement retains city scale',()=>{
 const p={x:162,y:223},town={jobs:[]};
 const state=localTown(town,p,0,0,daylight(0),{x:0,y:0},{w:720,h:460},null,null,false);
 assert.equal(state.near.name,'Fenja');assert.ok(state.folk.includes(state.near));
 moveTown(p,[],-1,1,0,1/60);
 assert.ok(Math.abs((p.x-162)*1.5-208/60)<1e-8);
});
test('equipment keys, gems, enchantments and skins never modify combat values',()=>{
 for(const base of ITEM_BASES)for(const kind of base.classes??['warrior']){
  const item={...base,baseId:base.id,sockets:['ruby'],affix:'test'};
  const p={kind,equipment:{[base.slot]:item},build:{runes:[1,0,0]}};
  const before=structuredClone(p);
  const view=appearance(p,key=>({model:key,material:'iron'}));
  const part=view.parts.find(v=>v.slot===base.slot);
  assert.ok(part.mount);assert.equal(part.material,'iron');assert.equal(part.damage,undefined);
  part.gems.pop();view.runes.pop();assert.deepEqual(p,before);
 }
});
test('continuous yaw, layer weights, recovery, hit, block and death precedence',()=>{
 const p={hp:1,kind:'warrior',direction:{x:1,y:.3},moving:true,gaitBlend:.4,knightAction:{clip:'attack1',direction:{x:0,y:1},elapsed:.2,duration:.4}};
 const a=actorState(p);
 assert.equal(a.upper,'attack1');assert.equal(a.lower,'walk');assert.equal(a.actionWeight,1);
 assert.equal(a.gaitWeight,.4);assert.equal(a.eventAt,.375);
 p.knightAction=null;p.knightRecoveryTimer=.1;
 assert.equal(actorState(p).facing,Math.atan2(.3,1));assert.equal(actorState(p).upper,'recovery');
 p.hurtTimer=.1;assert.equal(actorState(p).upper,'hurt');
 p.blockedHit=true;assert.equal(actorState(p).upper,'block');
 p.hp=0;assert.equal(actorState(p).lower,'death');
});
for(const kind of Object.keys(CLASSES))test(kind+' runs with a numeric socket profile and a replaceable view',()=>{
 const shot=p=>({x:p.x,y:p.y-27,mount:{x:p.x,y:p.y-27},aim:{x:1,y:0},angle:0});
 const sockets={height:27,shot,companion:shot,strike:shot,summon:shot,summoning:true,summonDuration:.66,
  impact:()=>({core:'white',radius:23,duration:.26})};
 let tick=0;
 const controls={movement:()=>({x:-1,y:0}),aiming:()=>({x:1,y:0}),consumeDash:()=>tick===1,
  consumeAbility:()=>tick===65,attacking:()=>tick===0&&kind!=='alchemist',
  consumeLobRelease:()=>tick===0,lobTarget:p=>({x:p.x+200,y:p.y})};
 const events=[];
 const g=new Simulation(defaultProgress(),controls,{sockets,save:()=>true,emit:type=>events.push(type)});
 g.start(kind,517);g.enemies=[];
 let draws=0;
 const a=presentation(g,{camera(){},draw(f){draws++;assert.equal(f.actorState(f.player).kind,kind)}});
 const b=presentation(g,{camera(){},draw(f){draws++;assert.equal(f.version,1)}});
 for(;tick<120;tick++){
  const view=tick<5?a:b;
  view.step(1/60);view.paint();view.paint();
 }
 assert.equal(draws,240);assert.equal(events.filter(e=>e==='dash').length,1);
 assert.equal(events.filter(e=>['release','contact'].includes(e)).length,2);
});
