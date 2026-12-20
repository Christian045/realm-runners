import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {defaultProgress} from '../src/progression.js';
const aim={x:1,y:0};
function scene(kind,mode={}){
 const g=new Game(defaultProgress(),{});g.start(kind,734);Object.assign(g,mode);
 const p=g.player,e={x:p.x+50,y:p.y,type:'slime',hp:2000,maxHp:2000,radius:14,knock:{x:0,y:0},flash:0};
 g.enemies=[e];return {g,p,e};
}
function boss(e){e.type='boss';e.boss={phase:1,exposed:0}}
test('Mage ward refreshes after three hits and preserves stronger shields',()=>{
 const {g,p,e}=scene('mage');
 const hit=()=>g.hitEnemy(e,10,aim,{magic:true});
 hit();hit();assert.ok(!p.shield);hit();assert.equal(p.shield,11);
 p.shield=13;hit();hit();hit();assert.equal(p.shield,13);
});
test('Mage can exploit a boss opening, damage caps and transitions still apply',()=>{
 const {g,e}=scene('mage');boss(e);
 g.hitEnemy(e,100,aim,{magic:true});assert.equal(e.hp,1900);
 e.boss.exposed=.6;g.hitEnemy(e,100,aim,{magic:true});assert.equal(e.hp,1752);
 g.hitEnemy(e,500,aim,{magic:true});assert.equal(e.hp,1552);
 e.boss.transition=.5;g.hitEnemy(e,100,aim,{magic:true});assert.equal(e.hp,1552);
});
test('Alchemical reactions require active effects and only affect bosses',()=>{
 const {g,e}=scene('alchemist');e.burn=2;e.slow=1;e.poison=3;
 const hit=()=>g.hitEnemy(e,100,aim,{magic:true,proc:false});
 hit();assert.equal(e.hp,1900);boss(e);hit();assert.equal(e.hp,1758);
 e.slow=0;hit();assert.equal(e.hp,1630);
});
test('Charged arrows reward crowd control and marks apply only to companions',()=>{
 const {g,e}=scene('hunter');g.hitEnemy(e,100,aim,{charged:true});assert.equal(e.hp,1878);
 boss(e);g.hitEnemy(e,100,aim,{charged:true});assert.equal(e.hp,1778);
 const s=scene('summoner');s.e.sigilTime=1;
 s.g.hitEnemy(s.e,100,aim,{companion:true});assert.equal(s.e.hp,1882);
});
for(const mode of [{tower:true},{endless:true},{runMode:'nightmare'},{runMode:'nohit'}]){
 test('Other modes retain their projectile speed, shields and flask timing '+JSON.stringify(mode),()=>{
  const {g,p,e}=scene('mage',mode);assert.equal(g.standardDungeon,false);
  g.attack();g.updateHeroAction(1);const b=g.projectiles[0];
  assert.equal(Math.round(Math.hypot(b.vx,b.vy)),490);
  for(let n=0;n<3;n++)g.hitEnemy(e,10,aim,{magic:true});
  assert.ok(!p.shield);
  const a=scene('alchemist',mode);a.g.attack();a.g.updateHeroAction(1);
  assert.ok(a.g.projectiles[0].flight>=.52);
 });
}
test('Other familiars keep the full mark bonus, including the spirit',()=>{
 for(const kind of ['imp','spirit']){
  const {g,e}=scene('summoner');g.servant.kind=kind;e.sigilTime=2;
  g.hitEnemy(e,100,aim,{companion:true});assert.equal(e.hp,1872);
 }
});
test('Normal magic bolts fly faster, thrown flasks land earlier at the same target',()=>{
 const {g}=scene('mage');g.attack();g.updateHeroAction(1);
 const b=g.projectiles[0];assert.equal(Math.round(Math.hypot(b.vx,b.vy)),610);
 const times=[{}, {tower:true}].map(mode=>{
  const {g,p}=scene('alchemist',mode);
  g.throwFlask('burn',10,false,{x:p.x+80,y:p.y},aim,{x:p.x,y:p.y});
  return g.projectiles[0].flight;
 });
 assert.ok(Math.abs(times[1]-times[0]-.18)<1e-8);
});
