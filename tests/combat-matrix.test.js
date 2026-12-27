import test from 'node:test';
import assert from 'node:assert/strict';
import {Game} from '../src/game.js';
import {defaultProgress} from '../src/progression.js';
import {CLASSES} from '../src/data.js';
import {CHALLENGES} from '../src/motivation.js';
import {ITEM_BASES} from '../src/loot.js';
import {labSample} from '../src/animation-lab.js';
import {heroShot} from '../src/hero-aim.js';

test('lab markers follow the selected equipment across all eight directions',()=>{
 for(const item of ITEM_BASES.filter(i=>i.slot==='weapon'))for(const kind of item.classes){
  if(kind==='warrior')continue;
  for(let n=0;n<8;n++){
   const direction={x:Math.cos(n*Math.PI/4),y:Math.sin(n*Math.PI/4)};
   const {player,shot}=labSample(kind,'attack',direction,.5,false,item.id);
   assert.equal(player.equipment.weapon.baseId,item.id);
   const live=heroShot(player);
   assert.deepEqual([shot.x,shot.y],[live.x,live.y]);
  }
 }
});

test('each class can enter combat and boss rooms in all modes and challenges',()=>{
 for(const kind of Object.keys(CLASSES))for(const mode of ['normal','tower','endless']){
  for(const challenge of Object.keys(CHALLENGES))for(const roomType of ['combat','boss']){
   let frame=0;
   const input={
    movement:()=>({x:Math.cos(frame/30),y:Math.sin(frame/30)}),
    aiming:()=>({x:Math.cos(frame/14),y:Math.sin(frame/14)}),
    attacking:()=>frame%50<30,consumeDash:()=>frame===52,consumeAbility:()=>frame===85
   };
   const progress=Object.assign(defaultProgress(),{bossKills:5,runs:10});
   const game=new Game(progress,input);
   assert.ok(game.setChallenge(challenge));
   if(mode==='tower')assert.ok(game.setTower(true));
   if(mode==='endless')assert.ok(game.setEndless(true));
   game.start(kind,903);
   const room=game.dungeon.rooms.find(r=>r.type===roomType);
   Object.assign(game.player,{x:room.cx,y:room.cy});
   game.entrance(room);
   const label=[kind,mode,challenge,roomType].join('/');
   assert.ok(game.enemies.length,label);
   for(;frame<180&&game.mode==='playing';frame++){
    game.update(1/60);
    for(const entity of [game.player,...game.enemies,...game.projectiles]){
     assert.ok(Number.isFinite(entity.x+entity.y),label);
    }
    assert.ok(Number.isFinite(game.player.hp),label);
   }
   assert.ok(frame>0,label);
  }
 }
});
