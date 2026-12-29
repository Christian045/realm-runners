import {Game} from './game.js?v=0.129.0';
import {restoreGear} from './characters.js?v=0.107.0';
import {cast} from './discipline.js?v=0.129.0';

// A private game instance keeps training, mastery, statistics and drops out of saves.
export function measure(hero){
 const h=structuredClone(hero),progress=h.progress;
 progress.persist=()=>true;
 progress.restore=p=>restoreGear(p,h);
 let tick=0,dummy;
 const g=new Game(progress,{
  movement:()=>({x:0,y:0}),aiming:()=>({x:1,y:0}),consumeDash:()=>false,
  attacking:()=>h.kind!=='alchemist'||tick%12!==0,consumeAbility:()=>true,
  consumeLobRelease:()=>tick%12===0,lobTarget:()=>({x:dummy.x,y:dummy.y})
 });
 g.start(h.kind,719);
 const room=g.dungeon.rooms[0];
 g.spawnRoom({...room,type:'combat'});
 dummy=g.enemies[0];
 const x=g.player.x+60,y=g.player.y;
 Object.assign(dummy,{x,y,type:'goblin',radius:18,hp:1e7,maxHp:1e7,damage:0,speed:0,cooldown:999,elite:false,eliteMod:null});
 g.enemies=[dummy];
 const update=g.updateEnemies.bind(g);
 g.updateEnemies=dt=>{
  update(dt);dummy.x=x;dummy.y=y;dummy.knock={x:0,y:0};dummy.cooldown=999;
 };
 const samples=[];
 for(tick=1;tick<=900;tick++){
  if(tick%30===1)cast(g);
  g.update(1/60);
  if(tick%300===0)samples.push(Math.round(dummy.maxHp-dummy.hp));
 }
 const total=samples[2];
 return {total,dps:Math.round(total/15),intervals:samples.map((v,i)=>v-(samples[i-1]||0))};
}
