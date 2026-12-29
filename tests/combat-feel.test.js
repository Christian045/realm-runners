import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanvas} from '@napi-rs/canvas';
import {CLASSES} from '../src/data.js';
import {Game} from '../src/game.js';
import {Input} from '../src/input.js';
import {defaultProgress} from '../src/progression.js';
import {attach,blank,cast,tickSkills,weapons} from '../src/discipline.js';
import {windupZone,specialZone,reaction,trailingHealth} from '../src/combat-cues.js';
import {skillGround,drawTechnique,enemyMotion,enemyFollow,contactArt} from '../src/combat-art.js';
import {roster} from '../src/enemy-art.js';

const make=kind=>{
 const controls=Object.assign(Object.create(Input.prototype),{keys:new Set(),mouse:{},stick:{x:0,y:0},aim:{x:1,y:0}});
 const g=new Game(defaultProgress(),controls);g.start(kind,517);g.enemies=[];return g;
};
function paint(p,draw){
 const canvas=createCanvas(264,264),c=canvas.getContext('2d');
 c.translate(132,132);c.scale(.28,.28);c.translate(-p.x,-p.y);
 const before=c.getTransform();draw(c);assert.deepEqual(c.getTransform(),before);
 const pixels=c.getImageData(0,0,264,264).data;
 let hash=0,n=0;
 for(let i=3;i<pixels.length;i+=4)if(pixels[i]){hash=(Math.imul(hash,31)+i)|0;n++}
 assert.ok(n>0);return hash;
}
for(const kind of Object.keys(CLASSES)){
 test(kind+' · all weapon previews use actual release position and leave combat untouched',()=>{
  const g=make(kind),p=g.player;
  for(const item of [null,...weapons(kind)]){
   p.equipment.weapon=item?{baseId:item.id}:null;
   p.direction={x:1,y:0};g.ability();
   const a=p.knightAction||p.heroAction;
   const before=structuredClone(a);
   p.x+=3;
   const z=windupZone(g);
   for(const quiet of [true,false])paint(p,c=>skillGround(c,g,quiet));
   assert.deepEqual(a,before);
   g.projectiles=[];g.effects=[];
   if(kind==='warrior')g.updateKnightAction(1);else g.updateHeroAction(1);
   assert.equal(windupZone(g),null);
   if(kind==='hunter'){
    assert.equal(g.projectiles.length,z.fan);
    const mid=g.projectiles[3];assert.ok(Math.abs(Math.atan2(mid.vy,mid.vx)-z.angle)<1e-6);
   }else if(kind==='summoner')assert.deepEqual([g.giant.x,g.giant.y],[z.x,z.y]);
   else if(kind==='alchemist')assert.deepEqual([g.projectiles[0].targetX,g.projectiles[0].targetY],[z.x,z.y]);
   else if(kind==='warrior')assert.equal(z.radius,145);
   else assert.ok(g.effects.some(f=>f.x===z.x&&f.y===z.y&&f.radius===z.radius));
   paint(p,c=>contactArt(c,{...p,weapon:item?.id,angle:0,critical:true},.6,false));
  }
 });
 test(kind+' · distinct technique silhouettes for every path, normal and reduced effects',()=>{
  const unique=new Set();
  for(let path=0;path<3;path++){
   const g=make(kind),p=g.player,b=blank();b.path=path;b.depth[path]=4;attach(p,{build:b,practice:{}});
   assert.ok(cast(g));tickSkills(g,1);
   const cue=g.effects.find(e=>e.type==='technique');
   assert.equal(cue.id,kind+path);
   cue.targets=[{x:p.x+60,y:p.y+6},{x:p.x+109,y:p.y+30}];
   unique.add(paint(p,c=>drawTechnique(c,cue,.73,false)));
   paint(p,c=>drawTechnique(c,cue,.75,true));
  }
  assert.equal(unique.size,3);
 });
}
test('technique buffers exactly once, expires early and respects resource limits',()=>{
 const g=make('mage'),p=g.player,b=blank();b.depth[0]=1;attach(p,{build:b,practice:{}});
 const press=()=>{g.input.queueTechnique();g.input.queueTechnique();for(let i=0;i<14;i++)g.update(1/60)};
 const count=()=>g.effects.filter(e=>e.type==='technique').length;
 p.skillWait=.21;press();assert.equal(count(),0);
 p.skillWait=.09;press();assert.equal(count(),1);
 p.skillWait=0;p.charge=0;g.effects=[];press();assert.equal(count(),0);
});
test('all enemy actions keep the foot pivot grounded through preparation, contact and recovery',()=>{
 for(const type of [...roster,'boss'])for(let n=0;n<8;n++){
  const d={x:Math.cos(n*Math.PI/4),y:Math.sin(n*Math.PI/4)};
  for(const state of [{windup:.1,windupMax:.35,lockedAim:d},{hurtTimer:.19,impact:d},{attackTimer:.19,strikeAim:d}]){
   const e={type,x:30,y:31,radius:20,...state},before=structuredClone(e);
   const c=createCanvas(96,96).getContext('2d');enemyMotion(c,e);enemyFollow(c,e);
   const t=c.getTransform(),y=e.y+e.radius*.72;
   assert.ok(Math.abs(e.x*t.a+y*t.c+t.e-e.x)<.001);
   assert.ok(Math.abs(e.x*t.b+y*t.d+t.f-y)<.001);
   assert.deepEqual(e,before);
  }
 }
 const e={hp:40,maxHp:100,trailStart:90,damageTrail:.42,hurtTimer:.21,impact:{x:1,y:0}};
 assert.ok(reaction(e).x>reaction({...e,type:'boss'}).x);
 assert.equal(trailingHealth(e),.9);e.damageTrail=0;assert.equal(trailingHealth(e),.4);
});
test('alchemist animation preview without a locked target draws no landing marker',()=>{
 const g=make('alchemist');
 g.ability();
 const a=g.player.heroAction;
 assert.ok(a.target);
 delete a.target;
 assert.equal(windupZone(g),null);
 const c=createCanvas(200,200).getContext('2d');
 skillGround(c,g,false);
 assert.equal(a.target,undefined);
});
